from django.db.models import Count, QuerySet
from rest_framework.exceptions import NotFound

from .models import Connection, ConnectionMember


def get_connection_or_404(*, connection_id) -> Connection:
    """단건 조회. 없으면 404."""
    try:
        return Connection.objects.get(id=connection_id)
    except Connection.DoesNotExist:
        raise NotFound("모임을 찾을 수 없습니다.")


def get_user_connections(*, user) -> QuerySet:
    """유저가 속한 모임 목록. member_count annotate 포함."""
    user_connection_ids = ConnectionMember.objects.filter(user=user).values_list(
        "connection_id",
        flat=True,
    )
    return (
        Connection.objects.filter(id__in=user_connection_ids)
        .annotate(member_count=Count("members", distinct=True))
        .prefetch_related("connectionmember_set")
        .order_by("-created_at")
    )


def get_connection_members(*, connection, page: int = 1, size: int = 50) -> tuple[QuerySet, int]:
    """멤버 목록 (페이징, 최대 50). (queryset, total) 반환."""
    size = min(size, 50)
    qs = (
        ConnectionMember.objects.filter(connection=connection)
        .select_related("user")
        .order_by("joined_at")
    )
    total = qs.count()
    offset = (page - 1) * size
    return qs[offset: offset + size], total


def get_member_or_404(*, connection, user_id) -> ConnectionMember:
    """특정 멤버 조회. 없으면 404."""
    try:
        return ConnectionMember.objects.select_related("user").get(
            connection=connection, user_id=user_id
        )
    except ConnectionMember.DoesNotExist:
        raise NotFound("해당 멤버를 찾을 수 없습니다.")
