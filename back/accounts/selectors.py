from django.db.models import Q
from .models import User


def search_users(*, query: str, exclude_user) -> list:
    return User.objects.filter(
        Q(nickname__icontains=query) | Q(email__icontains=query)
    ).exclude(id=exclude_user.id)[:20]
