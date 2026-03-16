from rest_framework.exceptions import ValidationError
from .models import User

def update_profile(*, user: User, data: dict) -> User:
    for field in ('nickname', 'profile_image'):
        if field in data:
            setattr(user, field, data[field])
    user.save()
    return user


def delete_user(*, user: User) -> None:
    user.is_active = False
    user.save(update_fields=['is_active'])


