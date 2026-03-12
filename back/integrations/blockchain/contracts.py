"""
Step 4: 온체인 머클루트 제출
- 릴레이어 지갑으로 스마트 컨트랙트에 updateAccessRoot(bytes32) 트랜잭션 전송
- MERKLE_CONTRACT_ADDRESS 또는 RELAYER_PRIVATE_KEY 미설정 시 BlockchainError raise
"""
import logging

from django.conf import settings

from .client import get_web3

logger = logging.getLogger(__name__)

# updateAccessRoot(bytes32 root) 단일 함수 ABI
MERKLE_CONTRACT_ABI = [
    {
        "inputs": [{"internalType": "bytes32", "name": "root", "type": "bytes32"}],
        "name": "updateAccessRoot",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    }
]


class BlockchainError(Exception):
    pass


def submit_merkle_root(*, merkle_root: str) -> str:
    """
    머클루트(hex string)를 스마트 컨트랙트에 제출.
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

    # bytes32로 변환
    root_bytes = bytes.fromhex(merkle_root)

    contract = w3.eth.contract(
        address=w3.to_checksum_address(contract_address),
        abi=MERKLE_CONTRACT_ABI,
    )
    account = w3.eth.account.from_key(private_key)

    tx = contract.functions.updateAccessRoot(root_bytes).build_transaction({
        "from": account.address,
        "nonce": w3.eth.get_transaction_count(account.address),
        "gas": 100_000,
        "gasPrice": w3.eth.gas_price,
    })
    signed = account.sign_transaction(tx)
    tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)

    logger.info("머클루트 온체인 제출 완료: tx=%s", tx_hash.hex())
    return tx_hash.hex()
