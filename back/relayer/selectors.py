from django.conf import settings
from .models import Network
import logging

logger = logging.getLogger(__name__)

def get_default_network() -> Network:
    """설정된 기본 네트워크를 반환하거나, 없으면 새로 생성합니다."""
    network = Network.objects.filter(rpc_url=settings.PRIVATE_CHAIN_RPC_URL).first()
        
    if not network:
        logger.warning("네트워크가 존재하지 않아 생성합니다.")
        network = Network.objects.create(
            name="SSAFY 네트워크",
            network_name="ssafy_private",
            chain_id=settings.CHAIN_ID,
            rpc_url=settings.PRIVATE_CHAIN_RPC_URL,
            explorer_url="",
            is_testnet=False,
        )
    return network