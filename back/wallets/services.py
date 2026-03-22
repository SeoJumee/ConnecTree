import secrets
from web3 import Web3
from eth_account import Account
from wallets.models import Wallet, WalletMember
from django.conf import settings
from utils.utils import get_abi

factory_address_raw = settings.CONTRACTS.get('AccountFactory')
FACTORY_ADDRESS = (
    Web3.to_checksum_address(factory_address_raw)
    if factory_address_raw
    else None
)

w3 = Web3(Web3.HTTPProvider(settings.RPC_URL))

factory_contract = (
    w3.eth.contract(
        address=FACTORY_ADDRESS,
        abi=get_abi(settings.ACCOUNT_FACTORY_ABI_PATH),
    )
    if FACTORY_ADDRESS
    else None
)

def create_wallet(user, user_password) -> Wallet:
    if factory_contract is None:
        raise ValueError("AccountFactory contract is not configured.")
    """
    유저 객체를 받아 EOA와 CA를 생성하고 DB에 저장 후 Wallet 객체를 반환합니다.
    """
    new_eoa = Account.create()
    private_key = new_eoa.key.hex()
    eoa_address = new_eoa.address

    encrypted_keystore = Account.encrypt(private_key, user_password)

    salt = secrets.randbits(256)
    owners = [eoa_address]
    
    ca_address = factory_contract.functions.getAddress(owners, salt).call()

    wallet = Wallet.objects.create(
        wallet_address=ca_address,
        type='PERSONAL',
        threshold=1,
        salt=str(salt),
        is_deployed=False
    )

    WalletMember.objects.create(
        wallet=wallet,
        user=user,
        signer_address=eoa_address,
        encrypted_priv_key=encrypted_keystore,
        role='OWNER'
    )

    return wallet