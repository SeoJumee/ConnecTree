from typing import Tuple
from wallets.models import WalletMember

def get_user_wallet_info(user) -> WalletMember:
    """
    특정 유저의 AA 지갑(CA) 정보를 담은 WalletMember 객체를 반환합니다.
    """
    member = WalletMember.objects.filter(user=user).select_related('wallet').first()
    if not member:
        raise ValueError("지갑이 존재하지 않는 사용자입니다.")
    return member
