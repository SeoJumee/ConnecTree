import secrets
import logging
from django.db import transaction
from django.conf import settings
from django.core.exceptions import ValidationError
from web3 import Web3

from integrations.blockchain.paymaster import build_paymaster_and_data
from integrations.blockchain.user_operations import get_user_op_hash, validate_user_op_signature
from utils.utils import get_abi
from wallets.models import Wallet, WalletMember as UserWalletMember, WalletType
from relayer.models import Network
from .models import (
    Vault, VaultMember, AssetAccount, AssetTransaction, VaultDetail, 
    TransactionApproval, VaultRole, TransactionStatus, TransactionType, VaultStatus
)
from . import selectors

from relayer.selectors import get_default_network

# 로거 설정
logger = logging.getLogger(__name__)
ONCHAIN_SYNC_UNSUPPORTED_MESSAGE = (
    "온체인 멀티시그 동기화가 구현되지 않아 멤버/threshold 변경을 지원하지 않습니다."
)

# Web3 및 컨트랙트 초기화
w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))
ENTRY_POINT_ABI = get_abi(getattr(settings, 'ENTRY_POINT_ABI_PATH', ''))
ACCOUNT_FACTORY_ABI = get_abi(getattr(settings, 'ACCOUNT_FACTORY_ABI_PATH', ''))
ACCOUNT_ABI = get_abi(getattr(settings, 'ACCOUNT_ABI_PATH', ''))

ENTRY_POINT_ADDRESS = Web3.to_checksum_address(getattr(settings, 'ENTRY_POINT_ADDRESS', '0x0000000000000000000000000000000000000000'))
FACTORY_ADDRESS = Web3.to_checksum_address(settings.CONTRACTS.get('AccountFactory', '0x0000000000000000000000000000000000000000'))

factory_contract = w3.eth.contract(address=FACTORY_ADDRESS, abi=ACCOUNT_FACTORY_ABI)
entry_point_contract = w3.eth.contract(address=ENTRY_POINT_ADDRESS, abi=ENTRY_POINT_ABI)

# ERC20 최소 ABI (SSF 토큰 전송용)
ERC20_ABI = [
    {
        "constant": False,
        "inputs": [{"name": "_to", "type": "address"}, {"name": "_value", "type": "uint256"}],
        "name": "transfer",
        "outputs": [{"name": "", "type": "bool"}],
        "type": "function"
    }
]
SSF_TOKEN_ADDRESS = getattr(settings, 'SSF_TOKEN_ADDRESS', None)

def _get_user_signer_address(user):
    """유저의 개인 지갑 EOA 주소를 안전하게 가져옴"""
    personal_info = UserWalletMember.objects.filter(user=user, wallet__type=WalletType.PERSONAL).first()
    if not personal_info:
        raise ValidationError(f"{user.username}의 개인 지갑이 존재하지 않습니다.")
    return Web3.to_checksum_address(personal_info.signer_address)

@transaction.atomic
def create_vault_service(creator_user, connection, vault_name, member_users, threshold, target_date=None, target_amount=None):
    """새로운 금고(Multisig) 생성"""
    total_signers = len(member_users)
    if threshold > total_signers or threshold < 1:
        raise ValidationError("유효하지 않은 정족수(Threshold)입니다.")

    # 1. 멤버 주소 수집 및 정렬
    owners = [_get_user_signer_address(user) for user in member_users]
    owners.sort() 
    salt = secrets.randbits(256)

    # 2. 온체인 주소 예측
    try:
        vault_address = factory_contract.functions.getAddress(owners, threshold, salt).call()
    except Exception as e:
        logger.error(f"주소 예측 실패: {str(e)}")
        raise ValidationError(f"금고 주소 생성 실패: {str(e)}")

    # 3. 모델 인스턴스 생성 (Wallet -> AssetAccount -> Vault)
    wallet = Wallet.objects.create(wallet_address=vault_address, type=WalletType.MULTISIG, salt=str(salt))
    
    network = get_default_network()

    
    if not network:
        logger.warning("활성화된 네트워크가 없습니다. 임시 더미 네트워크를 사용합니다.")
        network = Network.objects.create(
            name="Dummy Local Network",
            network_name="dummy_local",
            chain_id=1337,  # 로컬 테스트넷에서 흔히 쓰는 체인 ID
            native_symbol="DUMMY",
            rpc_url="http://127.0.0.1:8545",
            explorer_url="https://dummy-explorer.local",
            is_testnet=True
        )

    asset_account = AssetAccount.objects.create(user=creator_user, network=network, wallet=wallet, balance=0)

    vault = Vault.objects.create(
        asset=asset_account, connection=connection, vault_name=vault_name,
        vault_address=vault_address, total_signers=total_signers, threshold=threshold,
        vault_status=VaultStatus.ACTIVE, target_date=target_date, target_amount=target_amount
    )

    # 4. 멤버 관계 설정
    members_to_create = [
        VaultMember(vault=vault, user=user, role=VaultRole.ADMIN if user == creator_user else VaultRole.MEMBER)
        for user in member_users
    ]
    VaultMember.objects.bulk_create(members_to_create)

    return vault
def _aggregate_signatures(approvals, vault):
    """서명들을 주소 순서대로 정렬하여 병합 (ERC-4337 MultiSigAccount 호환)"""
    approvals_with_addr = []
    for app in approvals:
        addr = _get_user_signer_address(app.member.user)
        approvals_with_addr.append((addr, app.signature))
    
    # 주소 오름차순 정렬 (MultiSigAccount.sol의 signer > lastSigner 조건 충족)
    approvals_with_addr.sort(key=lambda x: x[0].lower())
    return "0x" + "".join([s[1].replace("0x", "") for s in approvals_with_addr])

@transaction.atomic
def propose_transfer_service(vault_id, proposer_user, to_address, amount, description, user_op_data):
    """
    금고 송금 제안 (프론트엔드에서 생성된 UserOperation 기반)
    user_op_data: 프론트엔드에서 조립된 UserOperation 객체
    """
    vault = selectors.get_vault_detail(vault_id=vault_id, user=proposer_user)
    proposer_member = vault.members.filter(user=proposer_user).first()
    signature = user_op_data.get("signature")
    if not signature:
        raise ValidationError("제안자 서명이 포함된 UserOperation이 필요합니다.")

    # 1. UserOperation 검증 (간단한 Sender 체크)
    if Web3.to_checksum_address(user_op_data['sender']) != Web3.to_checksum_address(vault.vault_address):
        raise ValidationError("UserOperation의 sender가 금고 주소와 일치하지 않습니다.")

    validate_user_op_signature(
        expected_signer=_get_user_signer_address(proposer_user),
        user_op_data=user_op_data,
        signature=signature,
    )

    sanitized_user_op = {key: value for key, value in user_op_data.items() if key != "userOpHash"}

    # 2. 트랜잭션 레코드 생성
    asset_tx = AssetTransaction.objects.create(
        account=vault.asset, to_address=to_address, amount=amount, 
        nonce=int(sanitized_user_op['nonce'], 16),
        type=TransactionType.EXPENSE, status=TransactionStatus.PENDING, 
        description=description,
        user_op_data=sanitized_user_op # 프론트에서 준 UserOp 원본 저장
    )

    VaultDetail.objects.create(
        transaction=asset_tx, vault=vault, proposer=proposer_user, 
        call_data=sanitized_user_op['callData']
    )

    # 3. 제안자 서명 저장
    TransactionApproval.objects.create(
        transaction=asset_tx, member=proposer_member, 
        signature=signature, is_approved=True
    )

    # 4. 정족수가 1인 경우 즉시 READY 전환
    if vault.threshold == 1:
        asset_tx.status = TransactionStatus.READY
        asset_tx.save()

    return asset_tx

@transaction.atomic
def approve_transaction_service(transaction_id, user, signature):
    """트랜잭션 승인 및 모든 서명 집합"""
    asset_tx = AssetTransaction.objects.select_for_update().get(id=transaction_id)
    vault_detail = asset_tx.vaultdetail_set.first()
    if not vault_detail:
        raise ValidationError("트랜잭션 상세 정보가 존재하지 않습니다.")
    vault = vault_detail.vault
    member = vault.members.filter(user=user).first()
    
    if not member: raise ValidationError("금고 멤버가 아닙니다.")
    if TransactionApproval.objects.filter(transaction=asset_tx, member=member).exists():
        raise ValidationError("이미 이 트랜잭션에 서명하였습니다.")

    validate_user_op_signature(
        expected_signer=_get_user_signer_address(user),
        user_op_data=asset_tx.user_op_data,
        signature=signature,
    )

    # 새 서명 저장
    TransactionApproval.objects.create(
        transaction=asset_tx, member=member, 
        signature=signature, is_approved=True
    )

    # 정족수 확인 및 서명 병합
    approvals = asset_tx.approvals.filter(is_approved=True)
    if approvals.count() >= vault.threshold and asset_tx.status == TransactionStatus.PENDING:
        # 모든 서명을 모아 최종 UserOperation 업데이트
        combined_signature = _aggregate_signatures(approvals, vault)
        
        # UserOp 데이터 업데이트
        updated_user_op = asset_tx.user_op_data.copy()
        updated_user_op['signature'] = combined_signature
        
        asset_tx.user_op_data = updated_user_op
        asset_tx.status = TransactionStatus.READY
        asset_tx.save()

    return asset_tx

@transaction.atomic
def update_vault_status_service(vault_id, user, new_status):
    """금고 상태 업데이트 (관리자 전용)"""
    vault = selectors.get_vault_detail(vault_id=vault_id, user=user)
    if not selectors.is_vault_admin(vault=vault, user=user):
        raise ValidationError("금고 관리자만 상태를 변경할 수 있습니다.")
    
    vault.vault_status = new_status
    vault.save(update_fields=['vault_status'])
    return vault

@transaction.atomic
def update_vault_member_service(vault_id, user, member_users):
    """금고 멤버 추가 (관리자 전용)"""
    vault = selectors.get_vault_detail(vault_id=vault_id, user=user)

    if not selectors.is_vault_admin(vault=vault, user=user):
        raise ValidationError("금고 관리자만 멤버를 추가할 수 있습니다.")

    existing_member_ids = {
        str(member_id)
        for member_id in VaultMember.objects.filter(vault=vault).values_list("user_id", flat=True)
    }
    requested_member_ids = {str(member_id) for member_id in member_users}

    if requested_member_ids - existing_member_ids:
        raise ValidationError(ONCHAIN_SYNC_UNSUPPORTED_MESSAGE)

    return vault

@transaction.atomic
def delete_vault_member_service(vault_id, user, member):
    """금고 멤버 삭제 (관리자 전용)"""
    vault = selectors.get_vault_detail(vault_id=vault_id, user=user)
    if not selectors.is_vault_admin(vault=vault, user=user):
        raise ValidationError("금고 관리자만 멤버를 삭제할 수 있습니다.")

    member_qs = VaultMember.objects.filter(vault=vault, user_id=member)

    if not member_qs.exists():
        raise ValidationError("삭제하려는 멤버가 금고에 존재하지 않습니다.")

    if str(user.id) == str(member):
        raise ValidationError("자기 자신은 삭제할 수 없습니다.")

    raise ValidationError(ONCHAIN_SYNC_UNSUPPORTED_MESSAGE)

    return vault

@transaction.atomic
def update_vault_name_service(vault_id, user, new_name):
    """금고 이름 업데이트 (관리자 전용)"""
    vault = selectors.get_vault_detail(vault_id=vault_id, user=user)
    if not selectors.is_vault_admin(vault=vault, user=user):
        raise ValidationError("금고 관리자만 이름을 변경할 수 있습니다.")
    
    vault.vault_name = new_name
    vault.save(update_fields=['vault_name'])
    return vault

@transaction.atomic
def update_vault_threshold_service(vault_id, user, new_threshold):
    """금고 정족수 업데이트 (관리자 전용)"""
    vault = selectors.get_vault_detail(vault_id=vault_id, user=user)
    if not selectors.is_vault_admin(vault=vault, user=user):
        raise ValidationError("금고 관리자만  최소 승인수를 변경할 수 있습니다.")

    new_threshold = int(new_threshold)
    if vault.total_signers < new_threshold:
        raise ValidationError("정족수가 참여자 수를 넘을 수 없습니다.")

    if vault.threshold != new_threshold:
        raise ValidationError(ONCHAIN_SYNC_UNSUPPORTED_MESSAGE)

    return vault

def get_user_op_data_service(vault_id, to_address, amount):
    """
    프론트엔드가 UserOperation을 생성하고 서명할 수 있도록 
    필요한 모든 온체인 데이터(nonce, initCode, gasPrice, callData)를 모아서 반환.
    """
    vault = Vault.objects.get(id=vault_id)
    checksum_vault_addr = Web3.to_checksum_address(vault.vault_address)
    salt = vault.asset.wallet.salt
    
    # 1. 온체인 배포 여부 확인 (initCode 결정)
    code = w3.eth.get_code(checksum_vault_addr)
    init_code = "0x"
    is_deployed = not (code == b'' or code == Web3.to_bytes(hexstr='0x'))
    
    if not is_deployed:
        # 배포 전이면 initCode 생성 (Factory 호출 데이터)
        owners = [_get_user_signer_address(m.user) for m in vault.members.all()]
        owners.sort()
        factory_data = factory_contract.encode_abi("createAccount", args=[owners, vault.threshold, int(salt)])
        init_code = FACTORY_ADDRESS + factory_data.replace("0x", "")

    # 2. 온체인 논스 및 현재 가스비 조회
    nonce = entry_point_contract.functions.getNonce(checksum_vault_addr, 0).call()
    gas_price = w3.eth.gas_price

    # 3. execute 메서드 호출용 callData 미리 인코딩
    account_contract = w3.eth.contract(abi=ACCOUNT_ABI)
    
    # SSF_TOKEN_ADDRESS가 있으면 토큰 전송, 없으면 네이티브 전송
    if SSF_TOKEN_ADDRESS:
        token_contract = w3.eth.contract(address=Web3.to_checksum_address(SSF_TOKEN_ADDRESS), abi=ERC20_ABI)
        # transfer(to, amount) 데이터 생성
        transfer_data = token_contract.encode_abi("transfer", args=[Web3.to_checksum_address(to_address), int(amount)])
        # execute(SSF_TOKEN_ADDRESS, 0, transfer_data)
        execute_call_data = account_contract.encode_abi(
            "execute", 
            args=[Web3.to_checksum_address(SSF_TOKEN_ADDRESS), 0, Web3.to_bytes(hexstr=transfer_data)]
        )
    else:
        execute_call_data = account_contract.encode_abi(
            "execute", 
            args=[Web3.to_checksum_address(to_address), int(amount), b'']
        )

    user_op = {
        'sender': checksum_vault_addr,
        'nonce': hex(nonce),
        'initCode': init_code,
        'callData': execute_call_data,
        'maxFeePerGas': hex(gas_price),
        'maxPriorityFeePerGas': hex(gas_price),
        'callGasLimit': hex(1000000) if not is_deployed else hex(500000),
        'verificationGasLimit': hex(600000) if not is_deployed else hex(300000),
        'preVerificationGas': hex(200000),
        'paymasterAndData': build_paymaster_and_data(),
        'signature': '0x',
        'is_deployed': is_deployed
    }
    user_op["userOpHash"] = get_user_op_hash(user_op)
    return user_op
