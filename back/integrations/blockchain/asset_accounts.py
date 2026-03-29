import logging

from django.conf import settings
from django.utils import timezone
from web3 import Web3

from vaults.models import AssetAccount


logger = logging.getLogger(__name__)
SSF_TOKEN_ADDRESS = getattr(settings, "SSF_TOKEN_ADDRESS", None)

ERC20_BALANCE_ABI = [
    {
        "constant": True,
        "inputs": [{"name": "_owner", "type": "address"}],
        "name": "balanceOf",
        "outputs": [{"name": "balance", "type": "uint256"}],
        "type": "function",
    }
]


def _get_web3_client(web3_client=None):
    return web3_client or Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))


def _get_token_contract(w3):
    if not SSF_TOKEN_ADDRESS:
        return None
    return w3.eth.contract(
        address=Web3.to_checksum_address(SSF_TOKEN_ADDRESS),
        abi=ERC20_BALANCE_ABI,
    )


def sync_asset_account_balance(account: AssetAccount, *, web3_client=None, token_contract=None):
    if not account or not getattr(account, "wallet", None):
        return account

    w3 = _get_web3_client(web3_client)
    checksum_wallet_address = Web3.to_checksum_address(account.wallet.wallet_address)

    try:
        if SSF_TOKEN_ADDRESS:
            contract = token_contract or _get_token_contract(w3)
            balance = contract.functions.balanceOf(checksum_wallet_address).call()
        else:
            balance = w3.eth.get_balance(checksum_wallet_address)
    except Exception as exc:
        logger.warning(
            "Failed to sync asset account balance for wallet %s: %s",
            account.wallet.wallet_address,
            exc,
        )
        return account

    account.balance = balance
    account.last_synced_block = timezone.now()
    account.save(update_fields=["balance", "last_synced_block"])
    return account


def sync_asset_accounts(accounts, *, web3_client=None):
    accounts = [account for account in accounts if account and getattr(account, "wallet", None)]
    if not accounts:
        return []

    w3 = _get_web3_client(web3_client)
    token_contract = _get_token_contract(w3) if SSF_TOKEN_ADDRESS else None
    synced_accounts = []
    seen_account_ids = set()

    for account in accounts:
        if account.id in seen_account_ids:
            continue
        seen_account_ids.add(account.id)
        synced_accounts.append(
            sync_asset_account_balance(
                account,
                web3_client=w3,
                token_contract=token_contract,
            )
        )

    return synced_accounts


def sync_asset_account_by_wallet_address(wallet_address: str, *, web3_client=None):
    account = (
        AssetAccount.objects.select_related("wallet")
        .filter(wallet__wallet_address__iexact=wallet_address)
        .first()
    )
    if not account:
        return None
    return sync_asset_account_balance(account, web3_client=web3_client)
