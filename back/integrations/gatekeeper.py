"""
Step 1: 오프체인 게이트키퍼
- 지갑 서명 검증 (eth_account)
- 서명 주소가 요청 유저와 연결된 지갑인지 확인
"""
import logging

from eth_account import Account
from eth_account.messages import encode_defunct
from rest_framework.exceptions import PermissionDenied

logger = logging.getLogger(__name__)


class GatekeeperError(PermissionDenied):
    pass


def verify_wallet_signature(*, wallet_address: str, sign_message: str, signature: str) -> str:
    """서명을 복호화하여 실제 서명자 주소를 반환."""
    try:
        msg = encode_defunct(text=sign_message)
        recovered = Account.recover_message(msg, signature=signature)
        return recovered
    except Exception as e:
        logger.warning("서명 복호화 실패: %s", e)
        raise GatekeeperError("유효하지 않은 서명입니다.")


def verify_write_permission(*, user, wallet_address: str, sign_message: str, signature: str) -> None:
    """
    글쓰기 권한 검증 (2단계):
    1. 서명 → 복호화 주소 == wallet_address
    2. wallet_address가 해당 유저의 WalletMember.signer_address에 등록되어 있는지 확인
    """
    # 1. 서명 검증
    recovered = verify_wallet_signature(
        wallet_address=wallet_address,
        sign_message=sign_message,
        signature=signature,
    )
    if recovered.lower() != wallet_address.lower():
        raise GatekeeperError("서명이 지갑 주소와 일치하지 않습니다.")

    # 2. 지갑 소유권 확인
    from wallets.models import WalletMember
    if not WalletMember.objects.filter(
        user=user,
        signer_address__iexact=wallet_address,
    ).exists():
        raise GatekeeperError("해당 지갑 주소가 계정에 연결되어 있지 않습니다.")
