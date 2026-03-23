import uuid as uuid_lib

from .models import User


def search_users(*, query: str, exclude_user):
    """UUID로만 유저를 조회한다."""
    try:
        uuid_lib.UUID(query)
    except ValueError:
        return User.objects.none()
    return User.objects.filter(id=query).exclude(id=exclude_user.id)


def get_shared_connections(*, user1, user2) -> list:
    """두 유저가 공통으로 속한 모임 목록."""
    from connections.models import Connection
    return list(
        Connection.objects.filter(members=user1)
        .filter(members=user2)
        .values('id', 'name')
    )
