from datetime import timedelta

from django.db.models import Q, QuerySet
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied

from .models import Content, ContentPermission, ContentStatus, ContentType


def get_accessible_contents(*, user, filters: dict | None = None) -> QuerySet:
    """본인이 ContentPermission에 등록된 콘텐츠만 반환. 삭제된 콘텐츠 제외."""
    permitted_ids = ContentPermission.objects.filter(user=user).values_list("content_id", flat=True)
    qs = (
        Content.objects.filter(id__in=permitted_ids)
        .exclude(status=ContentStatus.DELETED)
        .select_related("author")
    )

    if not filters:
        return qs.order_by("-created_at")

    if content_type := filters.get("type"):
        qs = qs.filter(type=content_type)
    if author_id := filters.get("author_id"):
        qs = qs.filter(author_id=author_id)
    if from_date := filters.get("from"):
        qs = qs.filter(created_at__gte=from_date)
    if to_date := filters.get("to"):
        qs = qs.filter(created_at__lte=to_date)
    if q := filters.get("q"):
        qs = qs.filter(Q(title__icontains=q) | Q(body_md__icontains=q))

    sort = filters.get("sort", "-created_at")
    return qs.order_by(sort)


def get_content_or_403(*, user, content_id) -> Content:
    """단건 조회. 없으면 404, 접근 권한 없으면 403."""
    try:
        content = (
            Content.objects.select_related("author")
            .prefetch_related("contentmediamapping_set__media", "contentpermission_set__user")
            .get(id=content_id)
        )
    except Content.DoesNotExist:
        raise NotFound("콘텐츠를 찾을 수 없습니다.")

    if content.status == ContentStatus.DELETED:
        raise NotFound("삭제된 콘텐츠입니다.")

    if not ContentPermission.objects.filter(content=content, user=user).exists():
        raise PermissionDenied("접근 권한이 없습니다.")

    return content


def get_upcoming_capsules(*, user, days: int = 30) -> QuerySet:
    """N일 이내 공개 예정 LOCKED 타임캡슐 목록."""
    now = timezone.now()
    deadline = now + timedelta(days=days)
    permitted_ids = ContentPermission.objects.filter(user=user).values_list("content_id", flat=True)
    return (
        Content.objects.filter(
            id__in=permitted_ids,
            type=ContentType.CAPSULE,
            status=ContentStatus.LOCKED,
            open_at__gte=now,
            open_at__lte=deadline,
        )
        .select_related("author")
        .order_by("open_at")
    )
