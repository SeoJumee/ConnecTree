# relayer/tasks.py
from celery import shared_task
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from web3 import Web3

from integrations.blockchain.asset_accounts import (
    sync_asset_account_by_wallet_address,
    sync_asset_accounts,
)
from integrations.blockchain.user_operations import format_user_op, get_user_op_hash
from relayer.models import Relayer, RelayerLog
from utils.utils import get_abi
from vaults.models import AssetTransaction, TransactionStatus


def _normalize_user_op_hash(user_op_hash):
    if user_op_hash is None:
        return None
    if isinstance(user_op_hash, bytes):
        return Web3.to_hex(user_op_hash).lower()
    return str(user_op_hash).lower()


def _get_user_op_events(entry_point, receipt):
    try:
        raw_events = entry_point.events.UserOperationEvent().process_receipt(receipt)
    except Exception:
        return {}

    events = {}
    for event in raw_events:
        args = event.get("args", {})
        normalized_hash = _normalize_user_op_hash(args.get("userOpHash"))
        if normalized_hash:
            events[normalized_hash] = args
    return events


@shared_task
def process_bundle_and_send():
    w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))
    entry_point_addr = Web3.to_checksum_address(settings.ENTRY_POINT_ADDRESS)
    entry_point = w3.eth.contract(
        address=entry_point_addr,
        abi=get_abi(settings.ENTRY_POINT_ABI_PATH),
    )

    with transaction.atomic():
        relayer = Relayer.objects.select_for_update().filter(is_active=True).first()
        if not relayer:
            return "No active relayer"

        pending_txs = list(
            AssetTransaction.objects.filter(status=TransactionStatus.READY)
            .select_related("account__wallet")
            .order_by("created_at")[:10]
        )
        if not pending_txs:
            return "No ready transactions"

        user_ops = [format_user_op(tx.user_op_data) for tx in pending_txs]
        chain_nonce = w3.eth.get_transaction_count(relayer.relayer_address, "pending")
        relayer.current_nonce = max(relayer.current_nonce, chain_nonce)

        try:
            gas_price = w3.eth.gas_price

            try:
                entry_point.functions.handleOps(user_ops, relayer.relayer_address).call(
                    {"from": relayer.relayer_address}
                )
            except Exception as exc:
                successful_ops = []
                successful_txs = []

                for index, tx in enumerate(pending_txs):
                    try:
                        entry_point.functions.handleOps(
                            [user_ops[index]],
                            relayer.relayer_address,
                        ).call({"from": relayer.relayer_address})
                        successful_ops.append(user_ops[index])
                        successful_txs.append(tx)
                    except Exception as individual_exc:
                        tx.status = TransactionStatus.FAILED
                        tx.save(update_fields=["status"])
                        user_op_hash = get_user_op_hash(tx.user_op_data)
                        RelayerLog.objects.create(
                            content_object=tx,
                            relayer=relayer,
                            user_op_hash=user_op_hash,
                            error_msg=f"Individual Simulation Failed: {individual_exc}",
                            relayer_nonce=relayer.current_nonce,
                            gas_used=0,
                            sent_at=timezone.now(),
                        )

                if not successful_txs:
                    return (
                        "Bundle Simulation Failed and no individual transactions succeeded: "
                        f"{exc}"
                    )

                user_ops = successful_ops
                pending_txs = successful_txs

            raw_tx = entry_point.functions.handleOps(
                user_ops,
                relayer.relayer_address,
            ).build_transaction(
                {
                    "from": relayer.relayer_address,
                    "nonce": relayer.current_nonce,
                    "gas": 5_000_000,
                    "gasPrice": gas_price,
                    "chainId": relayer.network.chain_id,
                }
            )

            signed_tx = w3.eth.account.sign_transaction(raw_tx, settings.RELAYER_PRIVATE_KEY)
            tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
            bundle_nonce = relayer.current_nonce

            for tx in pending_txs:
                tx.status = TransactionStatus.RELAYING
                tx.tx_hash = tx_hash.hex()
                tx.save(update_fields=["status", "tx_hash"])

            receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=60)
            user_op_events = _get_user_op_events(entry_point, receipt) if receipt.status == 1 else {}

            relayer.current_nonce = bundle_nonce + 1
            relayer.save(update_fields=["current_nonce"])

            successful_accounts = []
            for tx in pending_txs:
                user_op_hash = get_user_op_hash(tx.user_op_data)
                event_args = user_op_events.get(user_op_hash.lower())
                is_success = bool(receipt.status == 1 and event_args and event_args.get("success"))

                tx.status = TransactionStatus.SUCCESS if is_success else TransactionStatus.FAILED
                tx.save(update_fields=["status"])
                if is_success and tx.account.wallet and not tx.account.wallet.is_deployed:
                    tx.account.wallet.is_deployed = True
                    tx.account.wallet.save(update_fields=["is_deployed"])
                if is_success:
                    successful_accounts.append(tx.account)

                if receipt.status != 1:
                    error_msg = "Bundle transaction failed on-chain."
                elif not event_args:
                    error_msg = "UserOperationEvent not found in receipt."
                elif not event_args.get("success"):
                    error_msg = "UserOperation failed in bundle execution."
                else:
                    error_msg = None

                RelayerLog.objects.create(
                    content_object=tx,
                    relayer=relayer,
                    user_op_hash=user_op_hash,
                    tx_hash=tx_hash.hex(),
                    relayer_nonce=bundle_nonce,
                    gas_used=event_args.get("actualGasUsed", receipt.gasUsed) if event_args else receipt.gasUsed,
                    error_msg=error_msg,
                    sent_at=timezone.now(),
                )

            sync_asset_accounts(successful_accounts, web3_client=w3)
            return f"Bundle sent. Hash: {tx_hash.hex()}"
        except Exception as exc:
            for tx in pending_txs:
                tx.status = TransactionStatus.FAILED
                tx.save(update_fields=["status"])
            return f"Relayer Error: {exc}"


@shared_task
def fund_welcome_tokens_task(target_wallet_address, amount=100):
    w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))
    ssf_address = getattr(settings, "SSF_TOKEN_ADDRESS", None)
    relayer_priv_key = getattr(settings, "RELAYER_PRIVATE_KEY", None)

    if not ssf_address or not relayer_priv_key:
        return "Config missing: SSF_TOKEN_ADDRESS or RELAYER_PRIVATE_KEY"

    erc20_abi = [
        {
            "constant": False,
            "inputs": [{"name": "_to", "type": "address"}, {"name": "_value", "type": "uint256"}],
            "name": "transfer",
            "outputs": [{"name": "", "type": "bool"}],
            "type": "function",
        }
    ]

    try:
        relayer_account = w3.eth.account.from_key(relayer_priv_key)
        token_contract = w3.eth.contract(
            address=Web3.to_checksum_address(ssf_address),
            abi=erc20_abi,
        )

        tx = token_contract.functions.transfer(
            Web3.to_checksum_address(target_wallet_address),
            int(amount),
        ).build_transaction(
            {
                "from": relayer_account.address,
                "nonce": w3.eth.get_transaction_count(relayer_account.address, "pending"),
                "gas": 150_000,
                "gasPrice": w3.eth.gas_price,
                "chainId": (
                    int(settings.CHAIN_ID)
                    if hasattr(settings, "CHAIN_ID") and settings.CHAIN_ID
                    else w3.eth.chain_id
                ),
            }
        )

        signed_tx = w3.eth.account.sign_transaction(tx, relayer_priv_key)
        tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
        receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=60)
        if receipt.status == 1:
            sync_asset_account_by_wallet_address(target_wallet_address, web3_client=w3)
        return f"Welcome tokens (100 SSF) sent to {target_wallet_address}. Tx: {tx_hash.hex()}"
    except Exception as exc:
        return f"Failed to fund welcome tokens: {exc}"
