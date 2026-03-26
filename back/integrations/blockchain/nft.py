"""
ConnecTreeNFT 온체인 민팅
- NFT_CONTRACT_ADDRESS 또는 RELAYER_PRIVATE_KEY 미설정 시 NFTMintError raise
"""
import json
import logging
from pathlib import Path

from django.conf import settings

from .client import get_web3

logger = logging.getLogger(__name__)


class NFTMintError(Exception):
    pass


def _load_abi() -> list:
    artifact_path = (
        Path(settings.BASE_DIR).parent
        / "blockchain" / "artifacts" / "contracts"
        / "ConnecTreeNFT.sol" / "ConnecTreeNFT.json"
    )
    with open(artifact_path) as f:
        return json.load(f)["abi"]


def mint_nft(*, to_address: str, token_uri: str) -> dict:
    """
    ConnecTreeNFT.mint(to, tokenURI) 온체인 호출.

    Returns:
        {"token_id": str, "tx_hash": str, "contract_address": str}
    """
    contract_address = getattr(settings, "NFT_CONTRACT_ADDRESS", "")
    private_key = getattr(settings, "RELAYER_PRIVATE_KEY", "")

    if not contract_address or not private_key:
        raise NFTMintError(
            "NFT_CONTRACT_ADDRESS 또는 RELAYER_PRIVATE_KEY가 설정되지 않았습니다."
        )

    w3 = get_web3()
    if not w3.is_connected():
        raise NFTMintError("블록체인 노드에 연결할 수 없습니다.")

    abi = _load_abi()
    contract = w3.eth.contract(
        address=w3.to_checksum_address(contract_address),
        abi=abi,
    )
    account = w3.eth.account.from_key(private_key)

    tx = contract.functions.mint(
        w3.to_checksum_address(to_address),
        token_uri,
    ).build_transaction({
        "from": account.address,
        "nonce": w3.eth.get_transaction_count(account.address, "pending"),
        "gas": 200_000,
        "gasPrice": w3.eth.gas_price,
    })
    signed = account.sign_transaction(tx)
    tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=120)

    # NFTMinted 이벤트에서 tokenId 파싱
    logs = contract.events.NFTMinted().process_receipt(receipt)
    token_id = str(logs[0]["args"]["tokenId"]) if logs else ""

    logger.info("NFT 민팅 완료: tokenId=%s tx=%s", token_id, tx_hash.hex())
    return {
        "token_id": token_id,
        "tx_hash": tx_hash.hex(),
        "contract_address": contract_address,
    }
