from rest_framework.exceptions import ValidationError
from .models import User, Friendship, FriendshipStatus

def update_profile(*, user: User, data: dict) -> User:
    for field in ('nickname', 'profile_image'):
        if field in data:
            setattr(user, field, data[field])
    user.save()
    return user


def send_friend_request(*, from_user: User, to_user: User) -> Friendship:
    if from_user.id == to_user.id:
        raise ValidationError("자기 자신에게 친구 요청을 보낼 수 없습니다.")
    if Friendship.objects.filter(
        from_user=to_user, to_user=from_user, status=FriendshipStatus.ACCEPTED
    ).exists():
        raise ValidationError("이미 친구입니다.")
    friendship, created = Friendship.objects.get_or_create(
        from_user=from_user,
        to_user=to_user,
        defaults={'status': FriendshipStatus.PENDING}
    )
    if not created:
        raise ValidationError("이미 친구 요청을 보냈습니다.")
    return friendship


def respond_friend_request(*, friendship: Friendship, accept: bool) -> Friendship:
    friendship.status = FriendshipStatus.ACCEPTED if accept else FriendshipStatus.REJECTED
    friendship.save(update_fields=['status', 'updated_at'])
    return friendship


def delete_user(*, user: User) -> None:
    user.is_active = False
    user.save(update_fields=['is_active'])


