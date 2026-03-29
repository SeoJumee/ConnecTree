import json
import secrets
import logging
from datetime import datetime, timedelta
from typing import Any, Dict

from django.conf import settings
from eth_account import Account
from eth_account.messages import encode_defunct
from web3 import Web3

from utils.utils import get_abi
from wallets.models import Wallet, WalletMember
from vaults.models import AssetAccount
from wallets.selectors import get_user_wallet_info
from relayer.selectors import get_default_network

# 로거 설정
logger = logging.getLogger(__name__)

# 1. 중앙 설정을 통해 Web3 인스턴스 확보
w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))

# 2. ABI 로드 (Settings에 정의된 경로 활용)
ENTRY_POINT_ABI = get_abi(getattr(settings, 'ENTRY_POINT_ABI_PATH', ''))
ACCOUNT_FACTORY_ABI = get_abi(getattr(settings, 'ACCOUNT_FACTORY_ABI_PATH', ''))
ACCOUNT_ABI = get_abi(getattr(settings, 'ACCOUNT_ABI_PATH', ''))

ENTRY_POINT_ADDRESS = Web3.to_checksum_address(getattr(settings, 'ENTRY_POINT_ADDRESS', '0x0000000000000000000000000000000000000000'))
FACTORY_ADDRESS = Web3.to_checksum_address(settings.CONTRACTS.get('AccountFactory', '0x0000000000000000000000000000000000000000'))

# 컨트랙트 객체 생성
entry_point_contract = w3.eth.contract(address=ENTRY_POINT_ADDRESS, abi=ENTRY_POINT_ABI)
factory_contract = w3.eth.contract(address=FACTORY_ADDRESS, abi=ACCOUNT_FACTORY_ABI)

def create_wallet(user, user_password) -> Wallet:
    if factory_contract is None:
        raise ValueError("AccountFactory contract is not configured.")
    """
    유저 객체를 받아 EOA와 CA를 생성하고 DB에 저장 후 Wallet 객체를 반환합니다.
    개인 지갑은 threshold=1 (단일 서명).
    """
    new_eoa = Account.create()
    private_key = new_eoa.key.hex()
    eoa_address = new_eoa.address

    encrypted_keystore = Account.encrypt(private_key, user_password)

    salt = secrets.randbits(256)
    owners = [eoa_address]
    threshold = 1

    ca_address = factory_contract.functions.getAddress(owners, threshold, salt).call()

    wallet = Wallet.objects.create(
        wallet_address=ca_address,
        type='PERSONAL',
        salt=str(salt),
        is_deployed=False,
    )

    WalletMember.objects.create(
        wallet=wallet,
        user=user,
        signer_address=eoa_address,
        encrypted_priv_key=json.dumps(encrypted_keystore),
        role='OWNER',
    )
    
    AssetAccount.objects.create(user=user, network=get_default_network(), wallet=wallet, balance=0)

    # 신규 가입 유저에게 웰컴 토큰(100 SSF) 지급 (비동기)
    from relayer.tasks import fund_welcome_tokens_task
    fund_welcome_tokens_task.delay(ca_address, amount=100)

    return wallet

def get_personal_transfer_op_service(user, to_address, amount):
    """
    개인 AA 지갑에서 SSF 토큰을 송금하기 위한 UserOperation 데이터 생성
    """
    member = get_user_wallet_info(user)
    wallet = member.wallet
    checksum_wallet_addr = Web3.to_checksum_address(wallet.wallet_address)
    
    # 1. 온체인 배포 여부 확인 (initCode 결정)
    code = w3.eth.get_code(checksum_wallet_addr)
    init_code = b''
    is_deployed = not (code == b'' or code == Web3.to_bytes(hexstr='0x'))
    
    if not is_deployed:
        owners = [Web3.to_checksum_address(member.signer_address)]
        threshold = 1
        salt = int(wallet.salt)
        factory_data = factory_contract.encode_abi("createAccount", args=[owners, threshold, salt])
        init_code = Web3.to_bytes(hexstr=FACTORY_ADDRESS) + Web3.to_bytes(hexstr=factory_data.replace("0x", ""))

    # 2. 온체인 논스 및 가스비
    nonce = entry_point_contract.functions.getNonce(checksum_wallet_addr, 0).call()
    gas_price = w3.eth.gas_price

    # 3. SSF 토큰 전송용 callData (ERC20.transfer -> Wallet.execute)
    ssf_token_address = getattr(settings, 'SSF_TOKEN_ADDRESS', None)
    ERC20_ABI = [{"constant": False, "inputs": [{"name": "_to", "type": "address"}, {"name": "_value", "type": "uint256"}], "name": "transfer", "outputs": [{"name": "", "type": "bool"}], "type": "function"}]
    
    token_contract = w3.eth.contract(address=Web3.to_checksum_address(ssf_token_address), abi=ERC20_ABI)
    transfer_data = token_contract.encode_abi("transfer", args=[Web3.to_checksum_address(to_address), int(amount)])
    
    account_contract = w3.eth.contract(abi=ACCOUNT_ABI)
    execute_call_data = account_contract.encode_abi(
        "execute", 
        args=[Web3.to_checksum_address(ssf_token_address), 0, Web3.to_bytes(hexstr=transfer_data)]
    )

    return {
        'sender': checksum_wallet_addr,
        'nonce': hex(nonce),
        'initCode': '0x' + init_code.hex() if init_code else '0x',
        'callData': execute_call_data,
        'maxFeePerGas': hex(gas_price),
        'maxPriorityFeePerGas': hex(gas_price),
        'callGasLimit': hex(1000000) if not is_deployed else hex(500000),
        'verificationGasLimit': hex(600000) if not is_deployed else hex(300000),
        'preVerificationGas': hex(200000),
        'paymasterAndData': '0x',
        'is_deployed': is_deployed
    }

def authorize_service(user, password, session_key_address, duration_hours) -> str:
    """
    사용자의 AA 지갑에 특정 권한(현재는 세션 키)을 부여하는 서비스 로직.
    상세 로깅을 통해 처리 과정을 추적합니다.
    """
    member = get_user_wallet_info(user)
    wallet = member.wallet
    wallet_address = wallet.wallet_address
    checksum_wallet_address = Web3.to_checksum_address(wallet_address)
    encrypted_keystore = member.encrypted_priv_key
    
    logger.info(f"[Authorize] 시작: 유저={user.username}, 지갑={checksum_wallet_address}, 세션키={session_key_address}")
    
    # a. password로 keystore 복호화
    try:
        keystore_dict = json.loads(encrypted_keystore) if isinstance(encrypted_keystore, str) and encrypted_keystore.startswith('{') else encrypted_keystore
        private_key = Account.decrypt(keystore_dict, password)
        logger.debug("[Authorize] Keystore 복호화 성공 (Signer 준비 완료)")
    except Exception as e:
        logger.error(f"[Authorize] 복호화 실패: {str(e)}")
        raise ValueError("비밀번호가 일치하지 않거나 지갑 정보를 복호화할 수 없습니다.")

    try:
        # b. registerSessionKey(session_key_address, valid_until, allowance) 호출 데이터 인코딩
        valid_until = int((datetime.now() + timedelta(hours=duration_hours)).timestamp())
        
        if not ACCOUNT_ABI:
            logger.error("[Authorize] Account ABI 로드 실패")
            raise Exception("Account ABI를 로드할 수 없습니다. 설정을 확인하세요.")

        account_contract = w3.eth.contract(abi=ACCOUNT_ABI)
        allowance_amount = 0 # 현재는 기본값 0 (무제한 혹은 용도 제한 없음)
        
        # registerSessionKey는 external onlyAccount이므로, EntryPoint가 직접 호출하도록 callData 구성
        call_data = account_contract.encode_abi(
            "registerSessionKey",
            args=[Web3.to_checksum_address(session_key_address), valid_until, allowance_amount]
        )
        logger.debug(f"[Authorize] CallData 인코딩 완료: registerSessionKey(validUntil={valid_until})")

        # c. initCode 생성 (배포 전인 경우)
        init_code = b''
        code = w3.eth.get_code(checksum_wallet_address)
        is_deployed = not (code == b'' or code == Web3.to_bytes(hexstr='0x'))
        
        if not is_deployed:
            # PERSONAL 지갑의 경우 owner는 자기 자신(signer_address), threshold는 1
            owners = [Web3.to_checksum_address(member.signer_address)]
            threshold = 1 
            salt = int(wallet.salt)
            
            factory_data = factory_contract.encode_abi("createAccount", args=[owners, threshold, salt])
            init_code = Web3.to_bytes(hexstr=FACTORY_ADDRESS) + Web3.to_bytes(hexstr=factory_data.replace("0x", ""))
            logger.info(f"[Authorize] 미배포 지갑 확인: initCode 생성 완료 (salt={salt})")

        # d. UserOperation 딕셔너리 구성
        nonce = entry_point_contract.functions.getNonce(checksum_wallet_address, 0).call()
        gas_price = w3.eth.gas_price
        
        user_op = {
            'sender': checksum_wallet_address,
            'nonce': nonce,
            'initCode': init_code, 
            'callData': call_data,
            'callGasLimit': 1000000 if not is_deployed else 500000,
            'verificationGasLimit': 600000 if not is_deployed else 300000,
            'preVerificationGas': 100000,
            'maxFeePerGas': gas_price,
            'maxPriorityFeePerGas': gas_price,
            'paymasterAndData': b'',
            'signature': b''
        }
        logger.debug(f"[Authorize] UserOp 구성 완료: nonce={nonce}, is_deployed={is_deployed}")

        # e. UserOp Hash 생성 및 서명
        user_op_hash = entry_point_contract.functions.getUserOpHash(user_op).call()
        signed_message = Account.sign_message(encode_defunct(user_op_hash), private_key=private_key)
        
        # f. JSON RPC 전송용 데이터 정형화
        user_op_final = {
            'sender': user_op['sender'],
            'nonce': hex(user_op['nonce']),
            'initCode': '0x' + user_op['initCode'].hex() if user_op['initCode'] else '0x',
            'callData': '0x' + user_op['callData'].hex(),
            'callGasLimit': hex(user_op['callGasLimit']),
            'verificationGasLimit': hex(user_op['verificationGasLimit']),
            'preVerificationGas': hex(user_op['preVerificationGas']),
            'maxFeePerGas': hex(user_op['maxFeePerGas']),
            'maxPriorityFeePerGas': hex(user_op['maxPriorityFeePerGas']),
            'paymasterAndData': '0x',
            'signature': '0x' + signed_message.signature.hex()
        }

        # g. 번들러 RPC 엔드포인트로 전송
        bundler_rpc_url = getattr(settings, "BUNDLER_RPC_URL", getattr(settings, "PRIVATE_CHAIN_RPC_URL", "http://127.0.0.1:8545"))
        bundler_w3 = Web3(Web3.HTTPProvider(bundler_rpc_url))
        
        response = bundler_w3.provider.make_request(
            "eth_sendUserOperation", 
            [user_op_final, ENTRY_POINT_ADDRESS]
        )
        
        if "error" in response:
            error_msg = response['error'].get('message', '알 수 없는 번들러 오류')
            logger.error(f"[Authorize] 번들러 응답 에러: {error_msg}")
            raise Exception(f"번들러 오류: {error_msg}")

        result_hash = response.get("result")
        
        # 배포 성공 가정 하에 상태 업데이트 (실제로는 트랜잭션 성공 확인 후가 좋으나 우선 반영)
        if not wallet.is_deployed:
            wallet.is_deployed = True
            wallet.save(update_fields=['is_deployed'])

        logger.info(f"[Authorize] 최종 성공! UserOpHash={result_hash}")
        return result_hash

    finally:
        private_key = None
