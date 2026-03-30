from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from web3 import Web3

from integrations.blockchain.paymaster import get_service_paymaster_address
from utils.utils import get_abi


class Command(BaseCommand):
    help = "Deposit native coin from the relayer EOA into EntryPoint for the configured paymaster."

    def add_arguments(self, parser):
        parser.add_argument(
            "amount_wei",
            type=int,
            help="Amount of native coin to deposit to the paymaster in wei.",
        )

    def handle(self, *args, **options):
        relayer_private_key = getattr(settings, "RELAYER_PRIVATE_KEY", None)
        paymaster_address = get_service_paymaster_address()
        entry_point_address = getattr(settings, "ENTRY_POINT_ADDRESS", None)

        if not relayer_private_key:
            raise CommandError("RELAYER_PRIVATE_KEY is not configured.")
        if not paymaster_address:
            raise CommandError("SERVICE_PAYMASTER_ADDRESS is not configured.")
        if not entry_point_address:
            raise CommandError("ENTRY_POINT_ADDRESS is not configured.")

        amount_wei = int(options["amount_wei"])
        if amount_wei <= 0:
            raise CommandError("amount_wei must be greater than 0.")

        w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))
        relayer_account = w3.eth.account.from_key(relayer_private_key)
        entry_point = w3.eth.contract(
            address=Web3.to_checksum_address(entry_point_address),
            abi=get_abi(settings.ENTRY_POINT_ABI_PATH),
        )

        chain_id = (
            int(settings.CHAIN_ID)
            if hasattr(settings, "CHAIN_ID") and settings.CHAIN_ID
            else w3.eth.chain_id
        )
        nonce = w3.eth.get_transaction_count(relayer_account.address, "pending")
        tx = entry_point.functions.depositTo(paymaster_address).build_transaction(
            {
                "from": relayer_account.address,
                "value": amount_wei,
                "nonce": nonce,
                "gas": 200_000,
                "gasPrice": w3.eth.gas_price,
                "chainId": chain_id,
            }
        )
        signed_tx = w3.eth.account.sign_transaction(tx, relayer_private_key)
        tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
        receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=60)

        if receipt.status != 1:
            raise CommandError(f"Paymaster deposit failed. Tx: {tx_hash.hex()}")

        deposit = entry_point.functions.balanceOf(paymaster_address).call()
        self.stdout.write(
            self.style.SUCCESS(
                f"Deposited {amount_wei} wei to paymaster {paymaster_address}. "
                f"Tx: {tx_hash.hex()} Current deposit: {deposit}"
            )
        )
