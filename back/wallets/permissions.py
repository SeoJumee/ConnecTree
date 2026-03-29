from rest_framework import permissions

from wallets.models import WalletMember


class HasWalletPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        return WalletMember.objects.filter(
            user=request.user,
            wallet__type="PERSONAL",
        ).exists()
