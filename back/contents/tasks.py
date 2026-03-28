import logging

from celery import shared_task
from django.db import transaction
from django.utils import timezone

logger = logging.getLogger(__name__)


@shared_task
def process_nft_mint_queue():
    """
    READY 상태 ValueToken을 배치로 온체인 민팅.
    Celery Beat에서 60초마다 호출.
    """
    from .models import ValueToken, ValueTokenStatus, SyncStatus
    from vaults.models import VaultStatus

    with transaction.atomic():
        pending_tokens = list(
            ValueToken.objects.select_for_update()
            .filter(status=ValueTokenStatus.READY)
            .order_by("created_at")[:10]
        )

    if not pending_tokens:
        return "No READY tokens"

    from integrations.blockchain.nft import mint_nft

    minted, failed = 0, 0
    for token in pending_tokens:
        try:
            vault_address = token.vault.vault_address
            result = mint_nft(to_address=vault_address, token_uri=token.token_uri)
            token.nft_token_id = result["token_id"]
            token.contract_address = result["contract_address"]
            token.status = ValueTokenStatus.MINTED
            token.save(update_fields=["nft_token_id", "contract_address", "status"])
            
            # NFT 발행 성공 시 금고 상태를 CLOSED로 변경
            if token.vault:
                token.vault.vault_status = VaultStatus.CLOSED
                token.vault.save(update_fields=["vault_status"])
                logger.info("금고 상태 폐쇄 완료: vault=%s", token.vault.id)

            if token.content:
                token.content.onchain_sync_status = SyncStatus.SYNCED
                token.content.save(update_fields=["onchain_sync_status"])
            minted += 1
            logger.info("NFT 민팅 완료: token=%s tx=%s", token.id, result["token_id"])
        except Exception as e:
            failed += 1
            logger.warning("NFT 민팅 실패, Content/Token 삭제 (재시도 가능): token=%s error=%s", token.id, e)
            content = token.content
            token.delete()
            if content:
                content.delete()

    return f"NFT 배치 민팅 완료: {minted}개 성공, {failed}개 실패"


@shared_task
def open_due_capsules():
    """
    open_at이 지난 LOCKED 타임캡슐을 ACTIVE로 전환.
    Celery Beat에서 주기적으로 호출.
    """
    from .models import Content, ContentStatus, ContentType

    now = timezone.now()
    updated = Content.objects.filter(
        type=ContentType.CAPSULE,
        status=ContentStatus.LOCKED,
        open_at__lte=now,
    ).update(status=ContentStatus.ACTIVE)

    if updated:
        logger.info("타임캡슐 자동 공개: %d개", updated)
    return updated
