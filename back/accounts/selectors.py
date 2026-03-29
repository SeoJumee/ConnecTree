import uuid as uuid_lib

from django.shortcuts import get_object_or_404

from vaults.models import AssetAccount, AssetTransaction
from wallets.models import WalletType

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


def get_personal_wallet_account(*, user) -> AssetAccount:
    return get_object_or_404(
        AssetAccount.objects.select_related("wallet", "network"),
        user=user,
        wallet__type=WalletType.PERSONAL,
    )


def get_personal_wallet_transactions(*, user):
    account = get_personal_wallet_account(user=user)
    transactions = (
        AssetTransaction.objects.filter(account=account)
        .select_related("account", "account__wallet", "account__network")
        .order_by("-created_at", "-id")
    )
    return account, transactions
