import random
import re

from django.core.cache import cache
from django.core.mail import send_mail
from django.core import signing
from rest_framework.exceptions import ValidationError

from .models import User

# ── 비밀번호 재설정 상수 ──────────────────────────────────────────────────────
_OTP_TTL = 60 * 5           # OTP 유효시간 5분
_RESET_TOKEN_TTL = 60 * 10  # reset_token 유효시간 10분
_RESET_SALT = 'pw_reset_confirm'
_PASSWORD_RE = re.compile(r'^(?=.*[A-Za-z])(?=.*[0-9])(?=.*[!@#$%^&*()])\S{8,30}$')


def _otp_cache_key(email: str) -> str:
    return f'pwd_reset_otp:{email.lower()}'


# ── 프로필 ────────────────────────────────────────────────────────────────────

def update_profile(*, user: User, data: dict) -> User:
    for field in ('nickname', 'profile_image', 'tree_type', 'tree_color'):
        if field in data:
            setattr(user, field, data[field])
    user.save()
    return user


def delete_user(*, user: User) -> None:
    user.is_active = False
    user.save(update_fields=['is_active'])


# ── 비밀번호 재설정 (OTP) ──────────────────────────────────────────────────────

def send_password_reset_code(*, email: str) -> None:
    """
    가입된 이메일로 6자리 OTP 발송.
    존재하지 않는 이메일도 동일 응답 (계정 존재 여부 노출 방지).
    """
    user = User.objects.filter(email__iexact=email, is_active=True).first()
    if not user:
        return

    code = f'{random.randint(0, 999999):06d}'
    cache.set(_otp_cache_key(email), code, timeout=_OTP_TTL)

    send_mail(
        subject='[ConnecTree] 비밀번호 재설정 인증번호',
        message=(
            f'안녕하세요, {user.nickname}님.\n\n'
            f'비밀번호 재설정 인증번호: {code}\n\n'
            f'인증번호는 5분간 유효합니다.\n'
            f'본인이 요청하지 않았다면 이 메일을 무시하세요.'
        ),
        from_email=None,  # settings.DEFAULT_FROM_EMAIL 사용
        recipient_list=[user.email],
        fail_silently=False,
    )


def verify_password_reset_code(*, email: str, code: str) -> str:
    """
    OTP 검증 후 10분 유효한 reset_token(서명된 문자열) 반환.
    실패 시 ValidationError.
    """
    cached = cache.get(_otp_cache_key(email))
    if not cached or cached != code:
        raise ValidationError({'code': '인증번호가 올바르지 않거나 만료되었습니다.'})

    cache.delete(_otp_cache_key(email))  # 1회용: 검증 즉시 삭제

    return signing.dumps({'email': email.lower()}, salt=_RESET_SALT)


def reset_password_with_token(*, reset_token: str, new_password: str) -> None:
    """
    reset_token 검증 후 비밀번호 변경 (10분 이내에만 유효).
    """
    try:
        data = signing.loads(reset_token, salt=_RESET_SALT, max_age=_RESET_TOKEN_TTL)
    except signing.SignatureExpired:
        raise ValidationError({'reset_token': '재설정 토큰이 만료되었습니다. 인증을 다시 시도하세요.'})
    except signing.BadSignature:
        raise ValidationError({'reset_token': '유효하지 않은 토큰입니다.'})

    if not _PASSWORD_RE.match(new_password):
        raise ValidationError({
            'new_password': '비밀번호는 영문·숫자·특수문자(!@#) 포함 8~30자여야 합니다.'
        })

    user = User.objects.filter(email__iexact=data['email'], is_active=True).first()
    if not user:
        raise ValidationError({'reset_token': '유효하지 않은 토큰입니다.'})

    if user.username and user.username.lower() in new_password.lower():
        raise ValidationError({'new_password': '비밀번호에 아이디를 포함할 수 없습니다.'})

    user.set_password(new_password)
    user.save(update_fields=['password'])
