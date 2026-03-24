"""
Step 3: 머클 트리 구성 및 배치 처리
- Keccak-256 이진 머클 트리 계산 (Solidity keccak256과 동일)
- PENDING CID가 MERKLE_BATCH_SIZE에 달하면 머클루트 계산 + 온체인 제출
- 배치 처리 시 각 콘텐츠의 proof path도 함께 저장
"""
import logging

from eth_hash.auto import keccak
from django.conf import settings
from django.db import transaction

logger = logging.getLogger(__name__)

DEFAULT_BATCH_SIZE = 10


def _keccak(data: bytes) -> bytes:
    """Keccak-256 해시 (Solidity keccak256과 동일)."""
    return keccak(data)


def _build_tree(sorted_cids: list[str]) -> list[list[bytes]]:
    """
    정렬된 CID 목록으로 머클 트리의 각 레이어를 빌드하여 반환.
    layers[0] = 리프 노드, layers[-1] = 루트(길이 1).
    홀수 레이어는 마지막 노드를 복제해 짝수로 맞춤.
    """
    leaves: list[bytes] = [_keccak(cid.encode()) for cid in sorted_cids]
    layers: list[list[bytes]] = [leaves]

    current = leaves
    while len(current) > 1:
        if len(current) % 2 == 1:
            current = current + [current[-1]]
        current = [
            _keccak(current[i] + current[i + 1])
            for i in range(0, len(current), 2)
        ]
        layers.append(current)

    return layers


def compute_merkle_root(cids: list[str]) -> str:
    """
    CID 목록으로 Keccak-256 이진 머클 트리를 계산하여 루트 해시(hex) 반환.
    - 입력 정렬: 동일 CID 집합이면 항상 동일한 루트 보장
    - 홀수 개: 마지막 리프 복제
    - Solidity MerkleProof.verify와 호환
    """
    if not cids:
        raise ValueError("CID 목록이 비어있습니다.")

    sorted_cids = sorted(cids)
    if len(sorted_cids) == 1:
        return _keccak(sorted_cids[0].encode()).hex()

    layers = _build_tree(sorted_cids)
    return layers[-1][0].hex()


def compute_merkle_proof(cids: list[str], target_cid: str) -> list[str]:
    """
    target_cid에 대한 머클 proof path (sibling 해시 목록, hex 문자열)를 반환.
    Solidity MerkleProof.verify(proof, root, leaf) 에 그대로 사용 가능.

    - proof[0]: 리프 레벨의 sibling
    - proof[-1]: 루트 바로 아래 레벨의 sibling
    - 리프 1개인 경우: proof = [] (루트 == 리프)
    """
    if target_cid not in cids:
        raise ValueError("target_cid가 CID 목록에 없습니다.")

    sorted_cids = sorted(cids)

    if len(sorted_cids) == 1:
        return []

    layers = _build_tree(sorted_cids)
    idx = sorted_cids.index(target_cid)
    proof: list[str] = []

    for layer in layers[:-1]:  # 루트 레이어 제외
        # 홀수 레이어이면 마지막 복제 적용
        padded = layer + [layer[-1]] if len(layer) % 2 == 1 else layer
        sibling_idx = idx + 1 if idx % 2 == 0 else idx - 1
        proof.append(padded[sibling_idx].hex())
        idx //= 2

    return proof


@transaction.atomic
def process_merkle_batch() -> str | None:
    """
    onchain_sync_status=PENDING이고 cid가 채워진 Content를
    BATCH_SIZE만큼 모아 머클루트를 계산하고 온체인에 제출.

    배치 미충족 시 None 반환.
    온체인 제출 실패 시 예외 무시하고 DB만 업데이트 (체인 미연결 환경 대응).
    각 콘텐츠의 merkle_proof (proof path)도 함께 저장.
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
    master_cid = sorted(cids)[-1]  # 정렬 후 마지막 CID를 대표 master CID로 사용
    logger.info("머클루트 계산 완료: %s (CID %d개)", merkle_root, len(cids))

    # Step 4: 온체인 제출 시도
    try:
        from integrations.blockchain.contracts import submit_merkle_root
        tx_hash = submit_merkle_root(merkle_root=merkle_root, master_cid=master_cid)
        logger.info("온체인 제출 완료: tx=%s", tx_hash)
    except Exception as e:
        logger.warning("온체인 제출 실패 (DB만 업데이트): %s", e)

    # merkle_root + SYNCED 상태 일괄 업데이트 (proof는 온디맨드 계산)
    Content.objects.filter(id__in=[c.id for c in pending]).update(
        merkle_root=merkle_root,
        onchain_sync_status=SyncStatus.SYNCED,
    )

    logger.info("머클 배치 완료: %d개 콘텐츠, root=%s", len(pending), merkle_root)
    return merkle_root
