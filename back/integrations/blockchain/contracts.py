"""
Step 4: 온체인 머클루트 제출
- 릴레이어 지갑으로 OffChainGatekeeper.updateMetadata(bytes32, string) 트랜잭션 전송
- MERKLE_CONTRACT_ADDRESS 또는 RELAYER_PRIVATE_KEY 미설정 시 BlockchainError raise
"""
import json
import logging
from pathlib import Path

from django.conf import settings

from .client import get_web3

logger = logging.getLogger(__name__)


def _load_abi() -> list:
    """OffChainGatekeeper ABI를 artifacts에서 로드."""
    artifact_path = (
        Path(settings.BASE_DIR).parent
        / "blockchain" / "artifacts" / "contracts"
        / "OffChainGatekeeper.sol" / "OffChainGatekeeper.json"
    )
    with open(artifact_path) as f:
        return json.load(f)["abi"]


class BlockchainError(Exception):
    pass


def submit_merkle_root(*, merkle_root: str, master_cid: str = "") -> str:
    """
    머클루트(hex string)와 master CID를 OffChainGatekeeper에 제출.
    성공 시 tx_hash(hex) 반환.
    """
    contract_address = getattr(settings, "MERKLE_CONTRACT_ADDRESS", None)
    private_key = getattr(settings, "RELAYER_PRIVATE_KEY", None)

    if not contract_address or not private_key:
        raise BlockchainError(
            "MERKLE_CONTRACT_ADDRESS 또는 RELAYER_PRIVATE_KEY가 설정되지 않았습니다."
        )

    w3 = get_web3()
    if not w3.is_connected():
        raise BlockchainError("블록체인 노드에 연결할 수 없습니다.")

    root_bytes = bytes.fromhex(merkle_root)

    contract = w3.eth.contract(
        address=w3.to_checksum_address(contract_address),
        abi=_load_abi(),
    )
    account = w3.eth.account.from_key(private_key)

    tx = contract.functions.updateMetadata(root_bytes, master_cid).build_transaction({
        "from": account.address,
        "nonce": w3.eth.get_transaction_count(account.address, "pending"),
        "gas": 100_000,
        "gasPrice": w3.eth.gas_price,
    })
    signed = account.sign_transaction(tx)
    tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)

    logger.info("머클루트 온체인 제출 완료: tx=%s", tx_hash.hex())
    return tx_hash.hex()
