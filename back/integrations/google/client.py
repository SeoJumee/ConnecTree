import requests
from django.conf import settings
from django.utils import timezone

GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"

SCOPES = [
    "https://www.googleapis.com/auth/calendar.readonly",
    "https://www.googleapis.com/auth/photoslibrary.readonly",
]


class GoogleAuthError(Exception):
    pass


def get_authorization_url(state: str = "") -> str:
    """Google OAuth 인증 URL 생성"""
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": " ".join(SCOPES),
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
    }
    query = "&".join(f"{k}={v}" for k, v in params.items())
    return f"{GOOGLE_AUTH_URL}?{query}"


def exchange_code_for_tokens(code: str) -> dict:
    """Authorization code → access/refresh token 교환"""
    resp = requests.post(GOOGLE_TOKEN_URL, data={
        "code": code,
        "client_id": settings.GOOGLE_CLIENT_ID,
        "client_secret": settings.GOOGLE_CLIENT_SECRET,
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "grant_type": "authorization_code",
    })
    if not resp.ok:
        raise GoogleAuthError(f"Token exchange failed: {resp.text}")
    return resp.json()


def refresh_access_token(refresh_token: str) -> str:
    """refresh_token으로 새 access_token 발급"""
    resp = requests.post(GOOGLE_TOKEN_URL, data={
        "refresh_token": refresh_token,
        "client_id": settings.GOOGLE_CLIENT_ID,
        "client_secret": settings.GOOGLE_CLIENT_SECRET,
        "grant_type": "refresh_token",
    })
    if not resp.ok:
        raise GoogleAuthError(f"Token refresh failed: {resp.text}")
    return resp.json()["access_token"]


def get_valid_access_token(external_account) -> str:
    """ExternalAccount에서 유효한 access_token 반환 (만료 시 자동 갱신)"""
    if external_account.token_expiry and external_account.token_expiry > timezone.now():
        return external_account.access_token

    new_token = refresh_access_token(external_account.refresh_token)
    external_account.access_token = new_token
    external_account.save(update_fields=["access_token"])
    return new_token
