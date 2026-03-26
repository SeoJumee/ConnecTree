"""voices API 뷰"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser


def _success(data=None, message="", status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)


def _error(message, code="ERROR", status_code=status.HTTP_400_BAD_REQUEST):
    return Response({"status": "error", "error_code": code, "message": message}, status=status_code)

from .selectors import get_my_voice_model, get_available_voice_models
from .serializers import (
    VoiceModelSerializer,
    AvailableVoiceModelSerializer,
    TTSRequestSerializer,
    VoiceAssetSerializer,
    GrantPermissionSerializer,
)
from .services import (
    start_voice_training,
    generate_tts,
    grant_voice_permission,
    revoke_voice_permission,
)


class TrainVoiceView(APIView):
    """POST /api/v1/voices/train — 녹음 파일 업로드 + 학습 시작"""
    parser_classes = [MultiPartParser]

    def post(self, request):
        files = request.FILES.getlist('files')
        if not files:
            return _error("녹음 파일을 첨부해 주세요.", "NO_FILES")

        voice_model = start_voice_training(user=request.user, files=files)
        return _success({"model_id": voice_model.id, "status": voice_model.status}, "학습을 시작했습니다.", status.HTTP_202_ACCEPTED)


class MyVoiceModelView(APIView):
    """GET /api/v1/voices/my-model — 내 음성 모델 상태 조회"""

    def get(self, request):
        voice_model = get_my_voice_model(request.user)
        if not voice_model:
            return _error("음성 모델이 없습니다.", "NOT_FOUND", status.HTTP_404_NOT_FOUND)
        serializer = VoiceModelSerializer(voice_model)
        return _success(serializer.data, "조회 완료")


class AvailableVoiceModelsView(APIView):
    """GET /api/v1/voices/available-models — 사용 가능한 모델 목록"""

    def get(self, request):
        models = get_available_voice_models(request.user)
        serializer = AvailableVoiceModelSerializer(models, many=True, context={'request': request})
        return _success(serializer.data, "조회 완료")


class TTSView(APIView):
    """POST /api/v1/voices/tts — TTS 생성"""

    def post(self, request):
        serializer = TTSRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return _error(serializer.errors, "INVALID_INPUT")

        asset = generate_tts(
            user=request.user,
            voice_model_id=str(serializer.validated_data['voice_model_id']),
            text=serializer.validated_data['text'],
            content_id=str(serializer.validated_data['content_id']) if serializer.validated_data.get('content_id') else None,
        )
        return _success(VoiceAssetSerializer(asset, context={'request': request}).data, "TTS 생성 완료", status.HTTP_201_CREATED)


class VoicePermissionView(APIView):
    """
    POST   /api/v1/voices/my-model/permissions      — 권한 부여
    DELETE /api/v1/voices/my-model/permissions/{user_id} — 권한 해제
    """

    def post(self, request):
        serializer = GrantPermissionSerializer(data=request.data)
        if not serializer.is_valid():
            return _error(serializer.errors, "INVALID_INPUT")

        grant_voice_permission(owner=request.user, target_user_id=str(serializer.validated_data['user_id']))
        return _success(None, "권한을 부여했습니다.", status.HTTP_201_CREATED)

    def delete(self, request, user_id):
        revoke_voice_permission(owner=request.user, target_user_id=str(user_id))
        return _success(None, "권한을 해제했습니다.")
