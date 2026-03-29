from django.db.models import Q, QuerySet
from rest_framework.exceptions import NotFound, PermissionDenied

from .models import Content, ContentPermission, ContentReadLog, ContentStatus, ContentType, ContentVisibility


def get_accessible_contents(*, user, filters: dict | None = None) -> QuerySet:
    """
    접근 가능한 콘텐츠 반환.
    - PUBLIC: 작성자와 어떤 모임이든 같은 모임에 속한 유저 + 본인
    - PRIVATE: 작성자 본인만
    - RELATIONSHIP: 지정된 특정 모임 멤버
    - SPECIFIC: ContentPermission에 등록된 유저
    """
    permitted_ids = ContentPermission.objects.filter(user=user).values_list("content_id", flat=True)
    user_connection_ids = user.connections.values_list("id", flat=True)

    # PUBLIC: 작성자가 속한 모임에 나도 속해 있으면 접근 가능
    from connections.models import ConnectionMember
    connected_user_ids = (
        ConnectionMember.objects.filter(connection_id__in=user_connection_ids)
        .values_list("user_id", flat=True)
    )

    qs = (
        Content.objects.filter(
            Q(author=user) |
            Q(visibility=ContentVisibility.PUBLIC, author_id__in=connected_user_ids) |
            Q(visibility=ContentVisibility.RELATIONSHIP, connection_id__in=user_connection_ids) |
            Q(visibility=ContentVisibility.SPECIFIC, id__in=permitted_ids)
        )
        .exclude(status=ContentStatus.DELETED)
        .select_related("author", "connection")
        .prefetch_related("contentmediamapping_set__media")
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
        qs = qs.filter(
            Q(title__icontains=q) |
            Q(body_md__icontains=q) |
            Q(author__nickname__icontains=q)
        )
    if connection_id := filters.get("connection_id"):
        qs = qs.filter(connection_id=connection_id)
    if filters.get("favorited") in ("true", "1", True):
        favorited_ids = (
            ContentReadLog.objects.filter(user=user, is_favorited=True)
            .values_list("content_id", flat=True)
        )
        qs = qs.filter(id__in=favorited_ids)
    # 캡슐 공개 여부 필터: is_opened=true → 공개된 캡슐, is_opened=false → 미공개 캡슐
    if filters.get("is_opened") in ("true", "1"):
        qs = qs.filter(type=ContentType.CAPSULE, status=ContentStatus.ACTIVE)
    elif filters.get("is_opened") in ("false", "0"):
        qs = qs.filter(type=ContentType.CAPSULE, status=ContentStatus.LOCKED)

    sort = filters.get("sort", "-created_at")
    if sort not in {"created_at", "-created_at", "title", "-title"}:
        sort = "-created_at"
    return qs.order_by(sort)


def get_content_or_403(*, user, content_id) -> Content:
    """단건 조회. 없으면 404, 접근 권한 없으면 403."""
    try:
        content = (
            Content.objects.select_related("author", "connection")
            .prefetch_related("contentmediamapping_set__media", "contentpermission_set__user")
            .get(id=content_id)
        )
    except Content.DoesNotExist:
        raise NotFound("콘텐츠를 찾을 수 없습니다.")

    if content.status == ContentStatus.DELETED:
        raise NotFound("삭제된 콘텐츠입니다.")

    user_connection_ids = list(user.connections.values_list("id", flat=True))
    has_permission = ContentPermission.objects.filter(content=content, user=user).exists()

    if content.visibility == ContentVisibility.PUBLIC:
        if content.author_id != user.id:
            from connections.models import ConnectionMember
            is_connected = ConnectionMember.objects.filter(
                connection_id__in=user_connection_ids,
                user_id=content.author_id,
            ).exists()
            if not is_connected:
                raise PermissionDenied("접근 권한이 없습니다.")
    elif content.visibility == ContentVisibility.PRIVATE:
        if content.author_id != user.id:
            raise PermissionDenied("접근 권한이 없습니다.")
    elif content.visibility == ContentVisibility.RELATIONSHIP:
        if content.connection_id not in user_connection_ids:
            raise PermissionDenied("접근 권한이 없습니다.")
    elif content.visibility == ContentVisibility.SPECIFIC:
        if content.author_id != user.id and not has_permission:
            raise PermissionDenied("접근 권한이 없습니다.")

    return content


def get_filter_options(*, user) -> dict:
    """필터 UI에 필요한 옵션 목록 반환."""
    from connections.models import Connection, ConnectionMember

    # 유저가 속한 모임 목록
    connection_ids = ConnectionMember.objects.filter(user=user).values_list("connection_id", flat=True)
    connections = (
        Connection.objects.filter(id__in=connection_ids)
        .values("id", "name")
        .order_by("name")
    )

    return {
        "types": [
            {"value": c[0], "label": c[1]}
            for c in ContentType.choices
        ],
        "sort_options": [
            {"value": "-created_at", "label": "최신순"},
            {"value": "created_at", "label": "오래된순"},
        ],
        "connections": [
            {"id": str(c["id"]), "name": c["name"]}
            for c in connections
        ],
    }


