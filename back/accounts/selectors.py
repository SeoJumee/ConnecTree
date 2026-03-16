from django.db.models import Q
from .models import User, Friendship, FriendshipStatus


def search_users(*, query: str, exclude_user) -> list:
    return User.objects.filter(
        Q(nickname__icontains=query) | Q(email__icontains=query)
    ).exclude(id=exclude_user.id)[:20]


def get_friends(*, user):
    return Friendship.objects.filter(
        Q(from_user=user) | Q(to_user=user),
        status=FriendshipStatus.ACCEPTED
    ).select_related('from_user', 'to_user')


def get_received_requests(*, user):
    return Friendship.objects.filter(
        to_user=user, status=FriendshipStatus.PENDING
    ).select_related('from_user')
