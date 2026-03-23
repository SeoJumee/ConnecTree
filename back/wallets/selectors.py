from rest_framework.exceptions import NotFound

from .models import Wallet, WalletMember


def get_my_wallets(*, user):
    """유저가 속한 지갑 목록 (WalletMember 기준)."""
    return (
        Wallet.objects.filter(members=user)
        .prefetch_related('walletmember_set__user')
        .order_by('-created_at')
    )


def get_wallet_or_404(*, wallet_id) -> Wallet:
    try:
        return Wallet.objects.get(id=wallet_id)
    except Wallet.DoesNotExist:
        raise NotFound("지갑을 찾을 수 없습니다.")


def get_wallet_member(*, wallet, user) -> WalletMember:
    try:
        return WalletMember.objects.get(wallet=wallet, user=user)
    except WalletMember.DoesNotExist:
        raise NotFound("해당 지갑의 멤버가 아닙니다.")
