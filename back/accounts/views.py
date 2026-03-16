from django.contrib.auth import get_user_model, authenticate
from django.conf import settings
from django.shortcuts import redirect as django_redirect
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
import requests as http_requests

from . import selectors, services
from .models import Friendship
from .serializers import (
    FriendshipSerializer,
    UserProfileSerializer,
    UserSearchSerializer,
    UserUpdateSerializer,
)

User = get_user_model()


def _success(data=None, message=""):
    return Response({"status": "success", "data": data, "message": message})


def _error(message, code="ERROR", status_code=400):
    return Response(
        {"status": "error", "error_code": code, "message": message},
        status=status_code
    )


# ── 토큰 (로그인/갱신/로그아웃) ──────────────────────────────────────────────

class TokenView(APIView):
    """
    POST   /api/v1/auth/tokens  - 로그인
    PUT    /api/v1/auth/tokens  - 액세스 토큰 갱신
    DELETE /api/v1/auth/tokens  - 로그아웃
    """

    def get_permissions(self):
        if self.request.method == 'DELETE':
            return [IsAuthenticated()]
        return [AllowAny()]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        user = authenticate(request, username=username, password=password)
        if not user:
            return _error("로그인 정보가 올바르지 않습니다.", "INVALID_CREDENTIALS", 401)
        refresh = RefreshToken.for_user(user)
        return _success({
            "access_token": str(refresh.access_token),
            "refresh_token": str(refresh),
            "user": {"id": str(user.id), "username": user.username, "nickname": user.nickname},
        }, "로그인 완료")

    def put(self, request):
        token_str = request.data.get('refresh_token') or request.COOKIES.get('connectree-refresh-token')
        try:
            refresh = RefreshToken(token_str)
            return _success({"access_token": str(refresh.access_token)}, "토큰 갱신 완료")
        except TokenError:
            return _error("유효하지 않은 토큰입니다.", "INVALID_TOKEN", 401)

    def delete(self, request):
        token_str = request.data.get('refresh_token') or request.COOKIES.get('connectree-refresh-token')
        if token_str:
            try:
                RefreshToken(token_str).blacklist()
            except TokenError:
                pass
        return _success(None, "로그아웃 완료")


# ── 비밀번호 재설정 ───────────────────────────────────────────────────────────

class PasswordResetView(APIView):
    """
    POST  /api/v1/auth/password-resets  - 재설정 이메일 발송
    PATCH /api/v1/auth/password-resets  - 비밀번호 변경
    """
    permission_classes = [AllowAny]

    def post(self, request):
        from dj_rest_auth.serializers import PasswordResetSerializer
        serializer = PasswordResetSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return _success(None, "비밀번호 재설정 이메일을 발송했습니다.")

    def patch(self, request):
        from dj_rest_auth.serializers import PasswordResetConfirmSerializer
        serializer = PasswordResetConfirmSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return _success(None, "비밀번호가 변경되었습니다.")


# ── OAuth 백엔드 콜백 ─────────────────────────────────────────────────────────

OAUTH_CONFIG = {
    'google': {
        'token_url': 'https://oauth2.googleapis.com/token',
        'userinfo_url': 'https://www.googleapis.com/oauth2/v2/userinfo',
        'client_id': lambda: settings.GOOGLE_CLIENT_ID,
        'client_secret': lambda: settings.GOOGLE_CLIENT_SECRET,
        'parse': lambda info: (info.get('email'), info.get('name')),
    },
    'kakao': {
        'token_url': 'https://kauth.kakao.com/oauth/token',
        'userinfo_url': 'https://kapi.kakao.com/v2/user/me',
        'client_id': lambda: getattr(settings, 'KAKAO_CLIENT_ID', ''),
        'client_secret': lambda: getattr(settings, 'KAKAO_CLIENT_SECRET', ''),
        'parse': lambda info: (
            info.get('kakao_account', {}).get('email'),
            info.get('kakao_account', {}).get('profile', {}).get('nickname'),
        ),
    },
    'naver': {
        'token_url': 'https://nid.naver.com/oauth2.0/token',
        'userinfo_url': 'https://openapi.naver.com/v1/nid/me',
        'client_id': lambda: getattr(settings, 'NAVER_CLIENT_ID', ''),
        'client_secret': lambda: getattr(settings, 'NAVER_CLIENT_SECRET', ''),
        'parse': lambda info: (
            info.get('response', {}).get('email'),
            info.get('response', {}).get('nickname'),
        ),
    },
}


class OAuthLoginView(APIView):
    """GET /api/v1/auth/oauth/{provider} - 소셜 로그인 인가 URL 반환"""
    permission_classes = [AllowAny]

    AUTHORIZE_URLS = {
        'google': 'https://accounts.google.com/o/oauth2/auth',
        'kakao': 'https://kauth.kakao.com/oauth/authorize',
        'naver': 'https://nid.naver.com/oauth2.0/authorize',
    }
    SCOPES = {
        'google': 'email profile',
        'kakao': '',
        'naver': '',
    }

    def get(self, _request, provider):
        config = OAUTH_CONFIG.get(provider)
        if not config:
            return _error("지원하지 않는 provider입니다.", "INVALID_PROVIDER", 400)

        base_url = getattr(settings, 'BASE_URL', 'http://localhost:8000')
        redirect_uri = f"{base_url}/api/v1/auth/oauth/{provider}/callback"

        import secrets
        state = secrets.token_urlsafe(16)

        params = {
            'client_id': config['client_id'](),
            'redirect_uri': redirect_uri,
            'response_type': 'code',
            'state': state,
        }
        scope = self.SCOPES.get(provider)
        if scope:
            params['scope'] = scope

        from urllib.parse import urlencode
        auth_url = f"{self.AUTHORIZE_URLS[provider]}?{urlencode(params)}"
        return _success({"auth_url": auth_url}, "인가 URL 생성 완료")


class OAuthCallbackView(APIView):
    """GET /api/v1/auth/oauth/{provider}/callback - 백엔드에서 OAuth 콜백 처리 후 프론트로 리다이렉트"""
    permission_classes = [AllowAny]

    def get(self, request, provider):
        config = OAUTH_CONFIG.get(provider)
        if not config:
            return _error("지원하지 않는 provider입니다.", "INVALID_PROVIDER", 400)

        code = request.query_params.get('code')
        if not code:
            return _error("인가 코드가 없습니다.", "MISSING_CODE", 400)

        base_url = getattr(settings, 'BASE_URL', 'http://localhost:8000')
        redirect_uri = f"{base_url}/api/v1/auth/oauth/{provider}/callback"

        # 1. 코드 → 액세스 토큰 교환
        token_resp = http_requests.post(config['token_url'], data={
            'code': code,
            'client_id': config['client_id'](),
            'client_secret': config['client_secret'](),
            'redirect_uri': redirect_uri,
            'grant_type': 'authorization_code',
        })
        access_token = token_resp.json().get('access_token')
        if not access_token:
            return _error("소셜 로그인에 실패했습니다.", "OAUTH_FAILED", 400)

        # 2. 사용자 정보 조회
        userinfo = http_requests.get(
            config['userinfo_url'],
            headers={'Authorization': f'Bearer {access_token}'},
        ).json()
        email, nickname = config['parse'](userinfo)
        if not email:
            return _error("이메일 정보를 가져올 수 없습니다.", "NO_EMAIL", 400)

        # 3. 유저 생성 또는 조회
        user, created = User.objects.get_or_create(
            email=email.lower(),
            defaults={
                'username': email.split('@')[0],
                'nickname': nickname or f'user{User.objects.count()}',
            },
        )

        # 4. JWT 발급 후 프론트엔드로 리다이렉트
        refresh = RefreshToken.for_user(user)
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3000')
        return django_redirect(
            f"{frontend_url}/oauth/callback"
            f"?access_token={refresh.access_token}"
            f"&refresh_token={refresh}"
            f"&is_new={str(created).lower()}"
        )


# ── 유저 프로필 ───────────────────────────────────────────────────────────────

class UserMeView(APIView):
    """GET/PATCH/DELETE /api/v1/users/me"""
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return _success(serializer.data, "프로필 조회 완료")

    def patch(self, request):
        serializer = UserUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = services.update_profile(user=request.user, data=serializer.validated_data)
        return _success(UserProfileSerializer(user).data, "프로필 수정 완료")

    def delete(self, request):
        password = request.data.get('password')
        if not password:
            return _error("비밀번호를 입력해주세요.", "MISSING_PASSWORD")
        if not request.user.check_password(password):
            return _error("비밀번호가 올바르지 않습니다.", "INVALID_PASSWORD", 401)
        services.delete_user(user=request.user)
        return _success({"deleted": True}, "회원 탈퇴 완료")


class UserSearchView(APIView):
    """GET /api/v1/users?q="""

    def get(self, request):
        q = request.query_params.get('q', '').strip()
        if not q:
            return _error("검색어를 입력하세요.", "MISSING_QUERY")
        users = selectors.search_users(query=q, exclude_user=request.user)
        return _success(UserSearchSerializer(users, many=True).data, "검색 완료")


# ── 친구 ──────────────────────────────────────────────────────────────────────

class FriendListView(APIView):
    def get(self, request):
        friends = selectors.get_friends(user=request.user)
        return _success(FriendshipSerializer(friends, many=True).data, "친구 목록 조회 완료")


class FriendRequestView(APIView):
    def post(self, request):
        to_user_id = request.data.get('user_id')
        try:
            to_user = User.objects.get(id=to_user_id)
        except User.DoesNotExist:
            return _error("사용자를 찾을 수 없습니다.", "NOT_FOUND", 404)
        friendship = services.send_friend_request(from_user=request.user, to_user=to_user)
        return _success(FriendshipSerializer(friendship).data, "친구 요청 전송 완료")

    def get(self, request):
        requests = selectors.get_received_requests(user=request.user)
        return _success(FriendshipSerializer(requests, many=True).data, "받은 친구 요청 목록")


class FriendRequestRespondView(APIView):
    def patch(self, request, pk):
        try:
            friendship = Friendship.objects.get(id=pk, to_user=request.user)
        except Friendship.DoesNotExist:
            return _error("친구 요청을 찾을 수 없습니다.", "NOT_FOUND", 404)
        accept = request.data.get('accept', True)
        friendship = services.respond_friend_request(friendship=friendship, accept=accept)
        msg = "친구 요청 수락 완료" if friendship.status == 'ACCEPTED' else "친구 요청 거절 완료"
        return _success(FriendshipSerializer(friendship).data, msg)
