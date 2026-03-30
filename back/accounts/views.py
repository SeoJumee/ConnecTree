from django.contrib.auth import get_user_model, authenticate
from django.conf import settings
from django.http import Http404
from django.shortcuts import redirect as django_redirect
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
import requests as http_requests
from rest_framework import status
from datetime import timedelta
from django.utils import timezone
from integrations.blockchain.asset_accounts import sync_asset_account_balance
from wallets.services import create_wallet
from .models import SocialToken
from . import selectors, services
from .serializers import (
    UserProfileSerializer,
    UserSearchSerializer,
    UserUpdateSerializer,
    CheckUsernameInputSerializer,
    PersonalWalletSerializer,
    PersonalWalletTransactionSerializer,
)

User = get_user_model()


def _success(data=None, message="", status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)


def _error(message, code="ERROR", status_code=status.HTTP_400_BAD_REQUEST):
    return Response(
        {"status": "error", "error_code": code, "message": message},
        status=status_code
    )


class TokenView(APIView):
    def get_permissions(self):
        if self.request.method == 'DELETE':
            return [IsAuthenticated()]
        return [AllowAny()]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        user = authenticate(request, username=username, password=password)
        if not user:
            return _error("로그인 정보가 올바르지 않습니다.", "INVALID_CREDENTIALS", status.HTTP_401_UNAUTHORIZED)
        refresh = RefreshToken.for_user(user)
        return _success({
            "access_token": str(refresh.access_token),
            "refresh_token": str(refresh),
            "user": {"id": str(user.id), "username": user.username, "nickname": user.nickname},
        }, "로그인 완료")

    def put(self, request):
        token_str = request.data.get('refresh_token') or request.COOKIES.get('connectree-refresh-token')
        if not token_str:
            return _error("refresh_token이 필요합니다.", "MISSING_TOKEN", 401)
        try:
            refresh = RefreshToken(token_str)
            return _success({"access_token": str(refresh.access_token)}, "토큰 갱신 완료")
        except TokenError:
            return _error("유효하지 않은 토큰입니다.", "INVALID_TOKEN", status.HTTP_401_UNAUTHORIZED)

    def delete(self, request):
        token_str = request.data.get('refresh_token') or request.COOKIES.get('connectree-refresh-token')
        if token_str:
            try:
                RefreshToken(token_str).blacklist()
            except TokenError:
                pass
        return _success(None, "로그아웃 완료")


class PasswordResetView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip()
        if not email:
            return _error("이메일을 입력하세요.", "MISSING_EMAIL")
        services.send_password_reset_code(email=email)
        return _success(None, "인증번호가 발송되었습니다.")

    def patch(self, request):
        reset_token = request.data.get('reset_token', '').strip()
        new_password = request.data.get('new_password', '')
        if not reset_token or not new_password:
            return _error("reset_token과 new_password가 필요합니다.", "MISSING_FIELDS")
        services.reset_password_with_token(reset_token=reset_token, new_password=new_password)
        return _success(None, "비밀번호가 변경되었습니다.")


class PasswordResetVerifyView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip()
        code = request.data.get('code', '').strip()
        if not email or not code:
            return _error("email과 code가 필요합니다.", "MISSING_FIELDS")
        reset_token = services.verify_password_reset_code(email=email, code=code)
        return _success({"reset_token": reset_token}, "인증 완료")


OAUTH_CONFIG = {
    'google': {
        'token_url': 'https://oauth2.googleapis.com/token',
        'userinfo_url': 'https://www.googleapis.com/oauth2/v2/userinfo',
        'client_id': lambda: settings.GOOGLE_CLIENT_ID,
        'client_secret': lambda: settings.GOOGLE_CLIENT_SECRET,
        'parse': lambda info: (info.get('email'), info.get('name')),
    },
}


class CheckUsernameView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = CheckUsernameInputSerializer(data=request.data)
        
        serializer.is_valid(raise_exception=True)
        
        return _success(
            {"is_available": True}, "사용 가능한 아이디입니다."
        )


class OAuthLoginView(APIView):
    permission_classes = [AllowAny]

    AUTHORIZE_URLS = {
        'google': 'https://accounts.google.com/o/oauth2/v2/auth',
    }
    SCOPES = {
        'google': 'openid email profile https://www.googleapis.com/auth/calendar.readonly',
    }

    def get(self, _request, provider):
        config = OAUTH_CONFIG.get(provider)
        if not config:
            return _error("지원하지 않는 provider입니다.", "INVALID_PROVIDER", status.HTTP_400_BAD_REQUEST)

        base_url = getattr(settings, 'BASE_URL', 'http://localhost:8000')
        redirect_uri = f"{base_url}/auth/oauth/{provider}/callback/"

        import secrets
        state = secrets.token_urlsafe(16)

        params = {
            'client_id': config['client_id'](),
            'redirect_uri': redirect_uri,
            'response_type': 'code',
            'state': state,
            'access_type': 'offline',
            'prompt': 'consent',
            'include_granted_scopes': 'true',
        }
        scope = self.SCOPES.get(provider)
        if scope:
            params['scope'] = scope

        from urllib.parse import urlencode
        auth_url = f"{self.AUTHORIZE_URLS[provider]}?{urlencode(params)}"
        return _success({"auth_url": auth_url}, "인가 URL 생성 완료")


class OAuthCallbackView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, provider):
        config = OAUTH_CONFIG.get(provider)
        if not config:
            return _error("지원하지 않는 provider입니다.", "INVALID_PROVIDER", status.HTTP_400_BAD_REQUEST)

        code = request.query_params.get('code')
        if not code:
            return _error("인가 코드가 없습니다.", "MISSING_CODE", status.HTTP_400_BAD_REQUEST)

        base_url = getattr(settings, 'BASE_URL', 'http://localhost:8000')
        redirect_uri = f"{base_url}/auth/oauth/{provider}/callback/"

        token_resp = http_requests.post(
            config['token_url'],
            data={
                'code': code,
                'client_id': config['client_id'](),
                'client_secret': config['client_secret'](),
                'redirect_uri': redirect_uri,
                'grant_type': 'authorization_code',
            },
            timeout=10,
        )

        token_data = token_resp.json()
        print("GOOGLE TOKEN DATA:", token_data)
        access_token = token_data.get('access_token')

        if token_resp.status_code != 200 or not access_token:
            return _error("소셜 로그인에 실패했습니다.", "OAUTH_FAILED", 400)

        userinfo_resp = http_requests.get(
            config['userinfo_url'],
            headers={'Authorization': f'Bearer {access_token}'},
            timeout=10,
        )
        userinfo = userinfo_resp.json()

        email, nickname = config['parse'](userinfo)
        if not email:
            return _error("이메일 정보를 가져올 수 없습니다.", "NO_EMAIL", status.HTTP_400_BAD_REQUEST)

        user, created = User.objects.get_or_create(
            email=email.lower(),
            defaults={
                'username': email.split('@')[0],
                'nickname': nickname or f'user{User.objects.count()}',
            },
        )
        if created:
            create_wallet(user, "1234")

        refresh_token = token_data.get('refresh_token', '')
        scope = token_data.get('scope', '')
        expires_in = token_data.get('expires_in')

        expires_at = None
        if expires_in:
            try:
                expires_at = timezone.now() + timedelta(seconds=int(expires_in))
            except (TypeError, ValueError):
                expires_at = None

        SocialToken.objects.update_or_create(
            user=user,
            provider="google",
            defaults={
                'access_token': access_token,
                'refresh_token': refresh_token,
                'scope': scope,
                'expires_at': expires_at,
            }
        )

        refresh = RefreshToken.for_user(user)
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3000')
        return django_redirect(
            f"{frontend_url}/oauth/callback"
            f"?access_token={refresh.access_token}"
            f"&refresh_token={refresh}"
            f"&is_new={str(created).lower()}"
        )


class UserMeView(APIView):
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
            return _error("비밀번호가 올바르지 않습니다.", "INVALID_PASSWORD", status.HTTP_401_UNAUTHORIZED)
        services.delete_user(user=request.user)
        return _success({"deleted": True}, "회원 탈퇴 완료")


class UserWalletView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            account, transactions = selectors.get_personal_wallet_transactions(user=request.user)
            sync_asset_account_balance(account)
            data = PersonalWalletSerializer(account).data
            data["transactions"] = PersonalWalletTransactionSerializer(
                transactions,
                many=True,
            ).data
            return _success(data, "개인 지갑 조회 완료")
        except Http404:
            return _error("개인 지갑이 존재하지 않습니다.", "WALLET_NOT_FOUND", status.HTTP_404_NOT_FOUND)
        except Exception as exc:
            return _error(str(exc))


class UserSearchView(APIView):

    def get(self, request):
        q = request.query_params.get('q', '').strip()
        if not q:
            return _error("UUID를 입력하세요.", "MISSING_QUERY")
        users = selectors.search_users(query=q, exclude_user=request.user)
        return _success(UserSearchSerializer(users, many=True, context={'requesting_user': request.user}).data, "검색 완료")
