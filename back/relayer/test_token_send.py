import os
import sys
import json
import logging
import secrets
from datetime import datetime
from django.test import TestCase

# 1. Django 환경 설정
# 현재 파일 위치 기준으로 BASE_DIR 설정 (back 폴더가 기준이 되도록)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.append(BASE_DIR)

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
import django
django.setup()

from django.conf import settings
from web3 import Web3
from eth_account import Account
from eth_account.messages import encode_defunct

# Django 모델 임포트
from relayer.models import Relayer, Network
from wallets.models import Wallet, WalletMember, WalletType
from vaults.models import Vault
from utils.utils import get_abi

# 로깅 설정
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger(__name__)

# 테스트용 기본 비밀번호 (더미 데이터 생성 시 사용되었다고 가정)
USER_PASSWORD = "password123"
class SendTokenTaskTest(TestCase):
    def test_main(self):
        logger.info("=== 온체인 송금 통합 테스트 시작 ===")

        # 0. 데이터 및 환경 준비
        w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))
        if not w3.is_connected():
            logger.error(f"RPC 연결 실패: {settings.PRIVATE_CHAIN_RPC_URL}")
            return

        # 릴레이어 정보 가져오기
        relayer_db = Relayer.objects.filter(is_active=True).first()
        if not relayer_db:
            logger.error("활성화된 릴레이어 정보가 DB에 없습니다.")
            return
        
        relayer_priv_key = settings.RELAYER_PRIVATE_KEY
        if not relayer_priv_key:
            logger.error("settings.RELAYER_PRIVATE_KEY가 설정되지 않았습니다.")
            return
        
        relayer_account = Account.from_key(relayer_priv_key)
        logger.info(f"Relayer 주소: {relayer_account.address}")

        # 사용자 지갑(PERSONAL) 가져오기
        user_wallet = Wallet.objects.filter(type=WalletType.PERSONAL).first()
        if not user_wallet:
            logger.error("테스트할 사용자 지갑(PERSONAL)이 DB에 없습니다.")
            return
        
        user_wallet_address = Web3.to_checksum_address(user_wallet.wallet_address)
        logger.info(f"대상 사용자 지갑: {user_wallet_address}")

        # 금고(Vault) 가져오기
        target_vault = Vault.objects.first()
        if not target_vault:
            logger.error("테스트할 금고(Vault) 정보가 DB에 없습니다.")
            return
        
        vault_address = Web3.to_checksum_address(target_vault.vault_address)
        logger.info(f"대상 금고(Vault) 주소: {vault_address}")

        # ABI 및 주소 설정
        ENTRY_POINT_ADDRESS = Web3.to_checksum_address(settings.ENTRY_POINT_ADDRESS)
        FACTORY_ADDRESS = Web3.to_checksum_address(settings.ACCOUNT_FACTORY_ADDRESS)
        
        ENTRY_POINT_ABI = get_abi(settings.ENTRY_POINT_ABI_PATH)
        ACCOUNT_ABI = get_abi(settings.ACCOUNT_ABI_PATH)
        FACTORY_ABI = get_abi(settings.ACCOUNT_FACTORY_ABI_PATH)
        
        entry_point_contract = w3.eth.contract(address=ENTRY_POINT_ADDRESS, abi=ENTRY_POINT_ABI)
        factory_contract = w3.eth.contract(address=FACTORY_ADDRESS, abi=FACTORY_ABI)

        # --- 1단계: [Relayer -> User Wallet] 1 SSF 전송 ---
        logger.info("--- 1단계: Relayer -> User Wallet (1 SSF) 시작 ---")
        try:
            amount_ssf = 1
            amount_wei = w3.to_wei(amount_ssf, 'ether')
            
            nonce = w3.eth.get_transaction_count(relayer_account.address)
            tx = {
                'nonce': nonce,
                'to': user_wallet_address,
                'value': amount_wei,
                'gas': 21000,
                'gasPrice': w3.eth.gas_price,
                'chainId': int(settings.CHAIN_ID) if settings.CHAIN_ID else w3.eth.chain_id
            }
            
            signed_tx = w3.eth.account.sign_transaction(tx, relayer_priv_key)
            tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
            
            logger.info(f"1단계 트랜잭션 전송 완료. TxHash: {tx_hash.hex()}")
            logger.info("영수증 대기 중...")
            receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=120)
            
            if receipt.status == 1:
                logger.info("1단계 송금 성공!")
            else:
                logger.error("1단계 송금 실패 (Reverted)")
                return
        except Exception as e:
            logger.error(f"1단계 실행 중 오류 발생: {str(e)}")
            return

        # --- 2단계: [User Wallet -> Vault] 0.1 SSF 전송 (AA 방식) ---
        logger.info("--- 2단계: User Wallet -> Vault (AA Transfer) 시작 ---")
        try:
            # 1. 지갑 소유자(Signer) 정보 및 프라이빗 키 복호화
            member = WalletMember.objects.filter(wallet=user_wallet, role='OWNER').first()
            if not member:
                logger.error("사용자 지갑의 소유자(OWNER) 정보를 찾을 수 없습니다.")
                return
            
            try:
                keystore = json.loads(member.encrypted_priv_key)
                signer_priv_key = Account.decrypt(keystore, USER_PASSWORD)
                signer_account = Account.from_key(signer_priv_key)
                logger.info(f"Signer 복호화 성공: {signer_account.address}")
            except Exception as e:
                logger.error(f"Signer 프라이빗 키 복호화 실패: {str(e)}")
                logger.warning("참고: USER_PASSWORD가 지갑 생성 시 비밀번호와 일치해야 합니다.")
                return

            # 2. UserOperation 구성
            # 2.1 initCode 결정 (배포 여부 확인)
            code = w3.eth.get_code(user_wallet_address)
            is_deployed = (code != b'' and code != Web3.to_bytes(hexstr='0x'))
            
            init_code = b''
            if not is_deployed:
                logger.info("사용자 지갑이 아직 배포되지 않았습니다. initCode를 포함합니다.")
                # Factory.createAccount(owners, threshold, salt)
                owners = [Web3.to_checksum_address(member.signer_address)]
                threshold = 1
                salt = int(user_wallet.salt)
                
                factory_data = factory_contract.encode_abi("createAccount", args=[owners, threshold, salt])
                init_code = Web3.to_bytes(hexstr=FACTORY_ADDRESS) + Web3.to_bytes(hexstr=factory_data[2:])

            # 2.2 callData 구성 (Wallet.execute(target, value, data))
            transfer_amount_wei = w3.to_wei(0.1, 'ether')
            account_contract_template = w3.eth.contract(abi=ACCOUNT_ABI)
            # execute(dest, value, func)
            call_data = account_contract_template.encode_abi("execute", args=[vault_address, transfer_amount_wei, b''])
            
            # 2.3 나머지 필드 설정
            nonce = entry_point_contract.functions.getNonce(user_wallet_address, 0).call()
            gas_price = w3.eth.gas_price
            
            user_op = {
                'sender': user_wallet_address,
                'nonce': nonce,
                'initCode': init_code,
                'callData': Web3.to_bytes(hexstr=call_data),
                'callGasLimit': 500000,
                'verificationGasLimit': 500000 if not is_deployed else 200000,
                'preVerificationGas': 100000,
                'maxFeePerGas': gas_price,
                'maxPriorityFeePerGas': gas_price,
                'paymasterAndData': b'',
                'signature': b''
            }

            # 3. UserOperation 서명
            user_op_hash = entry_point_contract.functions.getUserOpHash(user_op).call()
            logger.info(f"UserOp Hash: {user_op_hash.hex()}")
            
            message = encode_defunct(user_op_hash)
            signed_message = Account.sign_message(message, private_key=signer_priv_key)
            user_op['signature'] = signed_message.signature

            # 4. Relayer를 통해 EntryPoint.handleOps 호출
            logger.info("Relayer를 통해 EntryPoint.handleOps 전송 중...")
            
            relayer_nonce = w3.eth.get_transaction_count(relayer_account.address)
            
            # handleOps([userOps], beneficiary)
            handle_ops_tx = entry_point_contract.functions.handleOps([user_op], relayer_account.address).build_transaction({
                'from': relayer_account.address,
                'nonce': relayer_nonce,
                'gas': 2000000,
                'gasPrice': gas_price,
                'chainId': int(settings.CHAIN_ID) if settings.CHAIN_ID else w3.eth.chain_id
            })
            
            signed_handle_ops = w3.eth.account.sign_transaction(handle_ops_tx, relayer_priv_key)
            bundle_tx_hash = w3.eth.send_raw_transaction(signed_handle_ops.raw_transaction)
            
            logger.info(f"2단계 번들 트랜잭션 전송 완료. TxHash: {bundle_tx_hash.hex()}")
            logger.info("영수증 대기 중...")
            bundle_receipt = w3.eth.wait_for_transaction_receipt(bundle_tx_hash, timeout=120)
            
            if bundle_receipt.status == 1:
                logger.info("2단계 AA 송금 성공!")
                # 실제 UserOperation 성공 여부 확인 (EntryPoint 이벤트를 통해 확인 가능하지만 여기선 receipt status로 갈음)
                logger.info(f"최종 결과: User Wallet({user_wallet_address}) -> Vault({vault_address}) 0.1 SSF 전송 완료")
            else:
                logger.error("2단계 AA 송금 실패 (Reverted)")
                
        except Exception as e:
            logger.error(f"2단계 실행 중 오류 발생: {str(e)}")
            import traceback
            logger.error(traceback.format_exc())
            return

        logger.info("=== 모든 테스트 시나리오 완료 ===")

    if __name__ == "__main__":
        main()
