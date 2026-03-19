"""
Web3 클라이언트 싱글톤.
BLOCKCHAIN_RPC_URL 미설정 시 로컬 Hardhat 노드(8545)로 연결 시도.
"""
import logging

from django.conf import settings
from web3 import Web3

logger = logging.getLogger(__name__)

_client: Web3 | None = None


def get_web3() -> Web3:
    global _client
    if _client is None:
        rpc_url = getattr(settings, "BLOCKCHAIN_RPC_URL", "http://127.0.0.1:8545")
        _client = Web3(Web3.HTTPProvider(rpc_url))
        if _client.is_connected():
            logger.info("Web3 연결 성공: %s", rpc_url)
        else:
            logger.warning("Web3 연결 실패: %s", rpc_url)
    return _client
