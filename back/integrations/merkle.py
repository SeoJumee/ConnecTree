"""
Step 3: 머클 트리 구성 및 배치 처리
- SHA-256 이진 머클 트리 계산
- PENDING CID가 MERKLE_BATCH_SIZE에 달하면 머클루트 계산 + 온체인 제출
"""
import hashlib
import logging

from django.conf import settings
from django.db import transaction

logger = logging.getLogger(__name__)

DEFAULT_BATCH_SIZE = 10


def compute_merkle_root(cids: list[str]) -> str:
    """
    CID 목록으로 SHA-256 이진 머클 트리를 계산하여 루트 해시(hex) 반환.
    - 입력 정렬: 동일 CID 집합이면 항상 동일한 루트 보장
    - 홀수 개: 마지막 리프 복제
    """
    if not cids:
        raise ValueError("CID 목록이 비어있습니다.")

    leaves: list[bytes] = [hashlib.sha256(cid.encode()).digest() for cid in sorted(cids)]

    if len(leaves) == 1:
        return leaves[0].hex()

    while len(leaves) > 1:
        if len(leaves) % 2 == 1:
            leaves.append(leaves[-1])  # 홀수 개 → 마지막 리프 복제
        leaves = [
            hashlib.sha256(leaves[i] + leaves[i + 1]).digest()
            for i in range(0, len(leaves), 2)
        ]

    return leaves[0].hex()


@transaction.atomic
def process_merkle_batch() -> str | None:
    """
    onchain_sync_status=PENDING이고 cid가 채워진 Content를
    BATCH_SIZE만큼 모아 머클루트를 계산하고 온체인에 제출.

    배치 미충족 시 None 반환.
    온체인 제출 실패 시 예외 무시하고 DB만 업데이트 (체인 미연결 환경 대응).
    """
    from contents.models import Content, SyncStatus

    batch_size = getattr(settings, "MERKLE_BATCH_SIZE", DEFAULT_BATCH_SIZE)

    pending = list(
        Content.objects.filter(
            onchain_sync_status=SyncStatus.PENDING,
        )
        .exclude(cid="")
        .order_by("created_at")
        .select_for_update()[:batch_size]
    )

    if len(pending) < batch_size:
        logger.debug("머클 배치 미충족 (%d/%d)", len(pending), batch_size)
        return None

    cids = [c.cid for c in pending]
    merkle_root = compute_merkle_root(cids)
    logger.info("머클루트 계산 완료: %s (CID %d개)", merkle_root, len(cids))

    # Step 4: 온체인 제출 시도
    try:
        from integrations.blockchain.contracts import submit_merkle_root
        tx_hash = submit_merkle_root(merkle_root=merkle_root)
        logger.info("온체인 제출 완료: tx=%s", tx_hash)
    except Exception as e:
        logger.warning("온체인 제출 실패 (DB만 업데이트): %s", e)

    # DB 일괄 업데이트
    ids = [c.id for c in pending]
    Content.objects.filter(id__in=ids).update(
        merkle_root=merkle_root,
        onchain_sync_status=SyncStatus.SYNCED,
    )

    return merkle_root
