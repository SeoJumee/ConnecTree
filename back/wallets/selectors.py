from typing import Tuple
from wallets.models import WalletMember

def get_user_wallet_info(user) -> Tuple[str, str]:
    """
    특정 유저의 AA 지갑(CA) 주소와 암호화된 keystore 데이터를 반환합니다.
    """
    # 사용자의 첫 번째 지갑 멤버 정보 조회 (보통 AA는 1:1 대응으로 가정)
    member = WalletMember.objects.filter(user=user).select_related('wallet').first()
    
    if not member:
        raise ValueError("지갑이 존재하지 않는 사용자입니다.")
        
    return member.wallet.wallet_address, member.encrypted_priv_key
