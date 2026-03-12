from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.core import signing
from django.utils import timezone
from datetime import timedelta

from integrations.google.client import get_authorization_url, exchange_code_for_tokens, GoogleAuthError
from integrations.google.calendar import get_calendar_events
from integrations.google.photos import get_media_items
from .models import ExternalAccount, ExternalEvent, ExternalProvider


def _success(data=None, message=""):
    return {"status": "success", "data": data or {}, "message": message}


def _error(code, message):
    return {"status": "error", "error_code": code, "message": message}


class GoogleAuthURLView(APIView):
    """
    GET /api/v1/externals/google/auth-url
    구글 로그인 URL 반환. 프론트는 이 URL로 사용자를 리다이렉트.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # state에 유저 ID를 서명해서 담음 → 콜백에서 꺼내 쓸 것
        state = signing.dumps(str(request.user.id))
        url = get_authorization_url(state=state)
        return Response(_success({"url": url}, "구글 인증 URL 생성 완료"))


class GoogleCallbackView(APIView):
    """
    GET /api/v1/externals/google/callback
    구글이 인증 후 code와 state를 들고 여기로 리다이렉트.
    state에서 유저 ID 복원 → 토큰 저장.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        code = request.GET.get("code")
        state = request.GET.get("state")

        if not code or not state:
            return Response(
                _error("INVALID_CALLBACK", "code 또는 state가 없습니다."),
                status=status.HTTP_400_BAD_REQUEST,
            )

        # state에서 유저 ID 복원 (1시간 유효)
        try:
            user_id = signing.loads(state, max_age=3600)
        except signing.BadSignature:
            return Response(
                _error("INVALID_STATE", "유효하지 않거나 만료된 state입니다."),
                status=status.HTTP_400_BAD_REQUEST,
            )

        # 구글에서 토큰 교환
        try:
            tokens = exchange_code_for_tokens(code)
        except GoogleAuthError as e:
            return Response(
                _error("GOOGLE_AUTH_FAILED", str(e)),
                status=status.HTTP_502_BAD_GATEWAY,
            )

        expiry = timezone.now() + timedelta(seconds=tokens.get("expires_in", 3600))

        # 캘린더/포토 각각 저장 (scope에 둘 다 포함)
        for provider in [ExternalProvider.GOOGLE_CALENDAR, ExternalProvider.GOOGLE_PHOTO]:
            ExternalAccount.objects.update_or_create(
                user_id=user_id,
                provider=provider,
                defaults={
                    "access_token": tokens["access_token"],
                    "refresh_token": tokens.get("refresh_token", ""),
                    "token_expiry": expiry,
                },
            )

        return Response(_success(message="구글 계정 연동 완료"))


class GoogleDisconnectView(APIView):
    """
    DELETE /api/v1/externals/google/disconnect
    구글 연동 해제 (토큰 삭제).
    """
    permission_classes = [IsAuthenticated]

    def delete(self, request):
        deleted, _ = ExternalAccount.objects.filter(user=request.user).delete()
        if not deleted:
            return Response(
                _error("NOT_CONNECTED", "연동된 구글 계정이 없습니다."),
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(_success(message="구글 연동 해제 완료"))


class GoogleCalendarSyncView(APIView):
    """
    POST /api/v1/externals/google/calendar/sync
    구글 캘린더 이벤트를 가져와 ExternalEvent에 저장.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        account = ExternalAccount.objects.filter(
            user=request.user,
            provider=ExternalProvider.GOOGLE_CALENDAR,
        ).first()

        if not account:
            return Response(
                _error("NOT_CONNECTED", "구글 캘린더가 연동되지 않았습니다."),
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            events = get_calendar_events(account)
        except GoogleAuthError as e:
            return Response(
                _error("CALENDAR_SYNC_FAILED", str(e)),
                status=status.HTTP_502_BAD_GATEWAY,
            )

        created_count = 0
        for event in events:
            start = event.get("start", {})
            event_time = start.get("dateTime") or start.get("date")
            if not event_time:
                continue

            _, created = ExternalEvent.objects.update_or_create(
                user=request.user,
                external_id=event["id"],
                defaults={
                    "title": event.get("summary", "(제목 없음)"),
                    "event_time": event_time,
                    "metadata": event,
                },
            )
            if created:
                created_count += 1

        return Response(_success(
            {"synced": len(events), "new": created_count},
            "캘린더 동기화 완료",
        ))


class GooglePhotosSyncView(APIView):
    """
    POST /api/v1/externals/google/photos/sync
    구글 포토 미디어 아이템을 가져와 ExternalEvent에 저장.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        account = ExternalAccount.objects.filter(
            user=request.user,
            provider=ExternalProvider.GOOGLE_PHOTO,
        ).first()

        if not account:
            return Response(
                _error("NOT_CONNECTED", "구글 포토가 연동되지 않았습니다."),
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            result = get_media_items(account)
        except GoogleAuthError as e:
            return Response(
                _error("PHOTOS_SYNC_FAILED", str(e)),
                status=status.HTTP_502_BAD_GATEWAY,
            )

        items = result.get("mediaItems", [])
        created_count = 0
        for item in items:
            created_time = item.get("mediaMetadata", {}).get("creationTime")
            if not created_time:
                continue

            _, created = ExternalEvent.objects.update_or_create(
                user=request.user,
                external_id=item["id"],
                defaults={
                    "title": item.get("filename", "(파일명 없음)"),
                    "event_time": created_time,
                    "metadata": item,
                },
            )
            if created:
                created_count += 1

        return Response(_success(
            {"synced": len(items), "new": created_count},
            "포토 동기화 완료",
        ))
