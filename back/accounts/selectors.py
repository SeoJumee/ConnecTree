import uuid as uuid_lib

from django.db.models import Q

from .models import User


def search_users(*, query: str, exclude_user) -> list:
    q = Q(nickname__icontains=query) | Q(email__icontains=query)
    try:
        uuid_lib.UUID(query)
        q |= Q(id=query)
    except ValueError:
        pass
    return User.objects.filter(q).exclude(id=exclude_user.id)[:20]


def get_shared_connections(*, user1, user2) -> list:
    """두 유저가 공통으로 속한 모임 목록."""
    from connections.models import Connection
    return list(
        Connection.objects.filter(members=user1)
        .filter(members=user2)
        .values('id', 'name')
    )
