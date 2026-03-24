import logging

from celery import shared_task
from django.utils import timezone

logger = logging.getLogger(__name__)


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
