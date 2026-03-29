"""voices API views."""
from rest_framework import status
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .selectors import get_available_voice_profiles, get_my_voice_profile
from .serializers import (
    AvailableVoiceProfileSerializer,
    GrantPermissionSerializer,
    TTSRequestSerializer,
    VoiceAssetSerializer,
    VoiceProfileSerializer,
)
from .services import (
    generate_tts,
    grant_voice_permission,
    revoke_voice_permission,
    start_voice_training,
)


def _success(data=None, message="", status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)


def _error(message, code="ERROR", status_code=status.HTTP_400_BAD_REQUEST):
    return Response({"status": "error", "error_code": code, "message": message}, status=status_code)


class TrainVoiceView(APIView):
    """Upload voice references and start profile preparation."""

    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]

    def post(self, request):
        files = request.FILES.getlist("files")
        if not files:
            return _error("녹음 파일을 첨부해 주세요.", "NO_FILES")

        if len(files) < 10:
            return _error("최소 10개의 녹음 파일이 필요합니다.", "TOO_FEW_FILES")

        voice_profile = start_voice_training(user=request.user, files=files)

        if voice_profile.status == "READY":
            message = "음성 프로필 준비가 완료되었습니다."
        elif voice_profile.status == "FAILED":
            message = "음성 프로필 생성에 실패했습니다. 녹음 품질 또는 파일 형식을 확인해 주세요."
        else:
            message = "음성 프로필을 준비 중입니다."

        return _success(
            {
                "profile_id": voice_profile.id,
                "status": voice_profile.status,
            },
            message,
            status.HTTP_202_ACCEPTED,
        )


class MyVoiceProfileView(APIView):
    """Return the current user's voice profile."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        voice_profile = get_my_voice_profile(request.user)
        if not voice_profile:
            return _error("음성 프로필이 없습니다.", "NOT_FOUND", status.HTTP_404_NOT_FOUND)

        serializer = VoiceProfileSerializer(voice_profile)
        return _success(serializer.data, "조회 완료")


class AvailableVoiceProfilesView(APIView):
    """Return voice profiles the current user can use for TTS."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        profiles = get_available_voice_profiles(request.user)
        serializer = AvailableVoiceProfileSerializer(
            profiles,
            many=True,
            context={"request": request},
        )
        return _success(serializer.data, "조회 완료")


class TTSView(APIView):
    """Generate TTS audio from a selected voice profile."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = TTSRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return _error(serializer.errors, "INVALID_INPUT")

        asset = generate_tts(
            user=request.user,
            voice_profile_id=str(serializer.validated_data["voice_profile_id"]),
            text=serializer.validated_data["text"],
            content_id=(
                str(serializer.validated_data["content_id"])
                if serializer.validated_data.get("content_id")
                else None
            ),
        )
        return _success(
            VoiceAssetSerializer(asset, context={"request": request}).data,
            "TTS 생성 완료",
            status.HTTP_201_CREATED,
        )


class VoicePermissionView(APIView):
    """Grant or revoke access to the owner's voice profile."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = GrantPermissionSerializer(data=request.data)
        if not serializer.is_valid():
            return _error(serializer.errors, "INVALID_INPUT")

        grant_voice_permission(
            owner=request.user,
            target_user_id=str(serializer.validated_data["user_id"]),
        )
        return _success(None, "권한을 부여했습니다.", status.HTTP_201_CREATED)

    def delete(self, request, user_id):
        revoke_voice_permission(owner=request.user, target_user_id=str(user_id))
        return _success(None, "권한을 해제했습니다.")