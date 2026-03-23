import json
import secrets

from django.conf import settings
from eth_account import Account
from web3 import Web3

from utils.utils import get_abi
from wallets.models import Wallet, WalletMember

FACTORY_ADDRESS = Web3.to_checksum_address(settings.CONTRACTS.get('AccountFactory'))

w3 = Web3(Web3.HTTPProvider(settings.RPC_URL))
factory_contract = w3.eth.contract(
    address=FACTORY_ADDRESS,
    abi=get_abi(settings.ACCOUNT_FACTORY_ABI_PATH),
)


def create_wallet(user, user_password) -> Wallet:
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

    return wallet
