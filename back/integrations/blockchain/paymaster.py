from django.conf import settings
from web3 import Web3


def get_service_paymaster_address() -> str | None:
    raw_address = getattr(settings, "SERVICE_PAYMASTER_ADDRESS", None)
    if not raw_address:
        return None
    return Web3.to_checksum_address(raw_address)


def build_paymaster_and_data() -> str:
    paymaster_address = get_service_paymaster_address()
    if not paymaster_address:
        return "0x"
    # EntryPoint v0.6 reads the first 20 bytes of paymasterAndData as the paymaster address.
    return paymaster_address
