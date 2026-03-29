from wallets.models import WalletMember


def get_user_wallet_info(user) -> WalletMember:
    member = (
        WalletMember.objects.filter(user=user, wallet__type="PERSONAL")
        .select_related("wallet")
        .first()
    )
    if not member:
        raise ValueError("개인 지갑이 존재하지 않는 사용자입니다.")
    return member
