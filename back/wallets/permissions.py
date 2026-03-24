from rest_framework import permissions
from wallets.models import WalletMember

class HasWalletPermission(permissions.BasePermission):
    """
    사용자가 인증되어 있고, 연결된 지갑(Wallet)이 존재하는지 확인하는 권한 클래스.
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        
        # 유저와 연결된 WalletMember 레코드가 존재하는지 확인
        return WalletMember.objects.filter(user=request.user).exists()
