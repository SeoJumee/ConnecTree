import json
import logging
import secrets

from django.conf import settings
from django.core.exceptions import ValidationError
from web3 import Web3
from eth_account import Account

from integrations.blockchain.paymaster import build_paymaster_and_data
from integrations.blockchain.user_operations import get_user_op_hash, validate_user_op_signature
from relayer.selectors import get_default_network
from utils.utils import get_abi
from vaults.models import AssetAccount, AssetTransaction, TransactionStatus, TransactionType
from wallets.models import Wallet, WalletMember
from wallets.selectors import get_user_wallet_info


logger = logging.getLogger(__name__)
w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))

ENTRY_POINT_ABI = get_abi(getattr(settings, "ENTRY_POINT_ABI_PATH", ""))
ACCOUNT_FACTORY_ABI = get_abi(getattr(settings, "ACCOUNT_FACTORY_ABI_PATH", ""))
ACCOUNT_ABI = get_abi(getattr(settings, "ACCOUNT_ABI_PATH", ""))

ENTRY_POINT_ADDRESS = Web3.to_checksum_address(
    getattr(settings, "ENTRY_POINT_ADDRESS", "0x0000000000000000000000000000000000000000")
)
FACTORY_ADDRESS = Web3.to_checksum_address(
    settings.CONTRACTS.get("AccountFactory", "0x0000000000000000000000000000000000000000")
)
SSF_TOKEN_ADDRESS = getattr(settings, "SSF_TOKEN_ADDRESS", None)

entry_point_contract = w3.eth.contract(address=ENTRY_POINT_ADDRESS, abi=ENTRY_POINT_ABI)
factory_contract = w3.eth.contract(address=FACTORY_ADDRESS, abi=ACCOUNT_FACTORY_ABI)

erc20_abi = [
    {
        "constant": False,
        "inputs": [{"name": "_to", "type": "address"}, {"name": "_value", "type": "uint256"}],
        "name": "transfer",
        "outputs": [{"name": "", "type": "bool"}],
        "type": "function",
    }
]


def _build_personal_init_code(member: WalletMember) -> bytes:
    wallet = member.wallet
    checksum_wallet_addr = Web3.to_checksum_address(wallet.wallet_address)
    code = w3.eth.get_code(checksum_wallet_addr)
    is_deployed = not (code == b"" or code == Web3.to_bytes(hexstr="0x"))
    if is_deployed:
        return b""

    owners = [Web3.to_checksum_address(member.signer_address)]
    factory_data = factory_contract.encode_abi(
        "createAccount",
        args=[owners, 1, int(wallet.salt)],
    )
    return Web3.to_bytes(hexstr=FACTORY_ADDRESS) + Web3.to_bytes(
        hexstr=factory_data.replace("0x", "")
    )


def _normalize_keystore(encrypted_priv_key: str | dict) -> dict:
    if isinstance(encrypted_priv_key, dict):
        return encrypted_priv_key
    return json.loads(encrypted_priv_key)


def create_wallet(user, user_password) -> Wallet:
    if factory_contract is None:
        raise ValueError("AccountFactory contract is not configured.")

    new_eoa = Account.create()
    private_key = new_eoa.key.hex()
    eoa_address = new_eoa.address

    # Frontend WebCrypto can decrypt PBKDF2-based keystore without handing the password to the server.
    encrypted_keystore = Account.encrypt(private_key, user_password, kdf="pbkdf2")

    salt = secrets.randbits(256)
    owners = [eoa_address]
    ca_address = factory_contract.functions.getAddress(owners, 1, salt).call()

    wallet = Wallet.objects.create(
        wallet_address=ca_address,
        type="PERSONAL",
        salt=str(salt),
        is_deployed=False,
    )

    WalletMember.objects.create(
        wallet=wallet,
        user=user,
        signer_address=eoa_address,
        encrypted_priv_key=json.dumps(encrypted_keystore),
        role="OWNER",
    )

    AssetAccount.objects.create(
        user=user,
        network=get_default_network(),
        wallet=wallet,
        balance=0,
    )

    from relayer.tasks import fund_welcome_tokens_task

    fund_welcome_tokens_task.delay(ca_address, amount=100)
    return wallet


def get_wallet_signing_material_service(user) -> dict:
    member = get_user_wallet_info(user)
    return {
        "wallet_address": member.wallet.wallet_address,
        "wallet_type": member.wallet.type,
        "signer_address": member.signer_address,
        "encrypted_keystore": _normalize_keystore(member.encrypted_priv_key),
    }


def get_personal_transfer_op_service(user, to_address, amount):
    if not SSF_TOKEN_ADDRESS:
        raise ValidationError("SSF_TOKEN_ADDRESS 설정이 필요합니다.")

    member = get_user_wallet_info(user)
    wallet = member.wallet
    checksum_wallet_addr = Web3.to_checksum_address(wallet.wallet_address)
    init_code = _build_personal_init_code(member)
    is_deployed = init_code == b""

    nonce = entry_point_contract.functions.getNonce(checksum_wallet_addr, 0).call()
    gas_price = w3.eth.gas_price

    token_contract = w3.eth.contract(
        address=Web3.to_checksum_address(SSF_TOKEN_ADDRESS),
        abi=erc20_abi,
    )
    transfer_data = token_contract.encode_abi(
        "transfer",
        args=[Web3.to_checksum_address(to_address), int(amount)],
    )

    account_contract = w3.eth.contract(abi=ACCOUNT_ABI)
    execute_call_data = account_contract.encode_abi(
        "execute",
        args=[
            Web3.to_checksum_address(SSF_TOKEN_ADDRESS),
            0,
            Web3.to_bytes(hexstr=transfer_data),
        ],
    )

    user_op = {
        "sender": checksum_wallet_addr,
        "nonce": hex(nonce),
        "initCode": "0x" + init_code.hex() if init_code else "0x",
        "callData": execute_call_data,
        "maxFeePerGas": hex(gas_price),
        "maxPriorityFeePerGas": hex(gas_price),
        "callGasLimit": hex(1_000_000) if not is_deployed else hex(500_000),
        "verificationGasLimit": hex(600_000) if not is_deployed else hex(300_000),
        "preVerificationGas": hex(200_000),
        "paymasterAndData": build_paymaster_and_data(),
        "signature": "0x",
        "is_deployed": is_deployed,
    }
    user_op["userOpHash"] = get_user_op_hash(user_op)
    return user_op


def submit_personal_transfer_service(*, user, user_op_data: dict, to_address: str, amount: int):
    member = get_user_wallet_info(user)
    wallet = member.wallet
    account = AssetAccount.objects.filter(user=user, wallet=wallet).select_related("wallet").first()
    if not account:
        raise ValidationError("개인지갑 자산 계정을 찾을 수 없습니다.")

    signature = user_op_data.get("signature")
    if not signature:
        raise ValidationError("서명된 UserOperation이 필요합니다.")

    if Web3.to_checksum_address(user_op_data["sender"]) != Web3.to_checksum_address(
        wallet.wallet_address
    ):
        raise ValidationError("UserOperation sender가 현재 사용자 지갑과 일치하지 않습니다.")

    validate_user_op_signature(
        expected_signer=member.signer_address,
        user_op_data=user_op_data,
        signature=signature,
    )

    sanitized_user_op = {
        key: value for key, value in user_op_data.items() if key != "userOpHash"
    }

    return AssetTransaction.objects.create(
        account=account,
        to_address=to_address,
        amount=int(amount),
        nonce=int(sanitized_user_op["nonce"], 16),
        type=TransactionType.EXPENSE,
        status=TransactionStatus.READY,
        description="개인 지갑 송금",
        user_op_data=sanitized_user_op,
    )
