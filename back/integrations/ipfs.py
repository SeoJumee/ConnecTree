"""
Step 2: 분산 저장소 (IPFS/Pinata) 업로드 + Kubo 이중화
- 콘텐츠 JSON → Pinata pinJSONToIPFS → CID 반환
- 반환된 CID를 Kubo(배포 서버 IPFS 노드)에 자동 pin → 실제 데이터 다운로드 보관
- PINATA_JWT 미설정 시 로컬 SHA-256 해시로 fallback (개발 환경)

조회 우선순위:
1. Kubo 게이트웨이 (서버 내부, 빠름)
2. Pinata 게이트웨이 (Kubo 실패 시 fallback)
"""
import hashlib
import json
import logging

import requests
from django.conf import settings

logger = logging.getLogger(__name__)


class IPFSUploadError(Exception):
    pass


class IPFSFetchError(Exception):
    pass


def upload_to_ipfs(*, content_data: dict) -> str:
    """
    콘텐츠 JSON을 Pinata에 업로드하고 CID를 반환.
    업로드 성공 시 Kubo에도 자동 pin (이중화).
    PINATA_JWT가 없으면 로컬 해시를 fallback CID로 사용.
    """
    pinata_jwt = getattr(settings, "PINATA_JWT", None)

    if not pinata_jwt:
        local_hash = hashlib.sha256(json.dumps(content_data, sort_keys=True).encode()).hexdigest()
        fake_cid = f"local-{local_hash[:46]}"
        logger.warning("PINATA_JWT 미설정 — 로컬 CID 사용: %s", fake_cid)
        return fake_cid

    try:
        response = requests.post(
            "https://api.pinata.cloud/pinning/pinJSONToIPFS",
            json={
                "pinataContent": content_data,
                "pinataMetadata": {"name": content_data.get("title", "content")},
            },
            headers={
                "Authorization": f"Bearer {pinata_jwt}",
                "Content-Type": "application/json",
            },
            timeout=30,
        )
        response.raise_for_status()
        cid = response.json()["IpfsHash"]
        logger.info("Pinata 업로드 완료: %s", cid)

        from integrations.tasks import pin_to_kubo_task
        pin_to_kubo_task.delay(cid)
        return cid
    except requests.RequestException as e:
        logger.error("IPFS 업로드 실패: %s", e)
        raise IPFSUploadError(f"IPFS 업로드 실패: {e}") from e


def fetch_from_ipfs(cid: str) -> dict:
    """
    CID로 IPFS에서 콘텐츠 JSON 조회.
    Kubo(서버 내부) → Pinata(외부) 순으로 시도.
    """
    kubo_url = getattr(settings, "KUBO_API_URL", "http://ipfs:5001")

    # 1. Kubo 우선 시도
    try:
        response = requests.post(
            f"{kubo_url}/api/v0/cat",
            params={"arg": cid},
            timeout=10,
        )
        response.raise_for_status()
        logger.info("Kubo에서 조회 완료: %s", cid)
        return response.json()
    except requests.RequestException as e:
        logger.warning("Kubo 조회 실패, Pinata로 fallback: %s", e)

    # 2. Pinata fallback
    try:
        response = requests.get(
            f"https://gateway.pinata.cloud/ipfs/{cid}",
            timeout=15,
        )
        response.raise_for_status()
        logger.info("Pinata에서 조회 완료: %s", cid)
        return response.json()
    except requests.RequestException as e:
        logger.error("IPFS 조회 실패 (Kubo + Pinata 모두 실패): %s", e)
        raise IPFSFetchError(f"IPFS 조회 실패: {e}") from e


def _pin_to_kubo(cid: str) -> None:
    """
    Kubo(배포 서버 IPFS 노드)에 CID를 pin.
    Pinata에서 실제 데이터를 다운로드해 서버에 물리적으로 보관.
    실패해도 글 작성은 정상 처리 (경고 로그만 남김).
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
        logger.warning("Kubo pin 실패 (Pinata 단독 보관): %s", e)
