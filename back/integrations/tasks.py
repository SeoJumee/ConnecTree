import logging

import requests
from celery import shared_task
from django.conf import settings

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=2, default_retry_delay=30)
def pin_to_kubo_task(self, cid: str) -> None:
    """
    Pinata에 업로드된 CID를 Kubo(배포 서버 IPFS 노드)에 비동기 pin.
    실패 시 30초 간격으로 최대 2회 재시도.
    """
    kubo_url = getattr(settings, "KUBO_API_URL", "http://ipfs:5001")
    try:
        response = requests.post(
            f"{kubo_url}/api/v0/pin/add",
            params={"arg": cid},
            timeout=60,
        )
        response.raise_for_status()
        logger.info("Kubo pin 완료: %s", cid)
    except requests.RequestException as e:
        logger.warning("Kubo pin 실패 (재시도 예정): %s", e)
        raise self.retry(exc=e)
