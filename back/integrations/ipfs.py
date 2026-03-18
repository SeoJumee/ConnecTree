"""
Step 2: 분산 저장소 (IPFS/Pinata) 업로드
- 콘텐츠 JSON → Pinata pinJSONToIPFS → CID 반환
- PINATA_JWT 미설정 시 로컬 SHA-256 해시로 fallback (개발 환경)
"""
import hashlib
import json
import logging

import requests
from django.conf import settings

logger = logging.getLogger(__name__)


class IPFSUploadError(Exception):
    pass


def upload_to_ipfs(*, content_data: dict) -> str:
    """
    콘텐츠 JSON을 IPFS에 업로드하고 CID를 반환.
    PINATA_JWT가 없으면 로컬 해시를 fallback CID로 사용.
    """
    pinata_jwt = getattr(settings, "PINATA_JWT", None)

    if not pinata_jwt:
        # 개발 환경 fallback: 로컬 SHA-256 해시를 CID 대용으로 사용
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
        logger.info("IPFS 업로드 완료: %s", cid)
        return cid
    except requests.RequestException as e:
        logger.error("IPFS 업로드 실패: %s", e)
        raise IPFSUploadError(f"IPFS 업로드 실패: {e}") from e
