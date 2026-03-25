"""voices API 뷰"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser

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
            return Response(
                {"status": "error", "error_code": "NO_FILES", "message": "녹음 파일을 첨부해 주세요."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        voice_model = start_voice_training(user=request.user, files=files)
        return Response(
            {"status": "success", "data": {"model_id": voice_model.id, "status": voice_model.status}, "message": "학습을 시작했습니다."},
            status=status.HTTP_202_ACCEPTED,
        )


class MyVoiceModelView(APIView):
    """GET /api/v1/voices/my-model — 내 음성 모델 상태 조회"""

    def get(self, request):
        voice_model = get_my_voice_model(request.user)
        if not voice_model:
            return Response(
                {"status": "error", "error_code": "NOT_FOUND", "message": "음성 모델이 없습니다."},
                status=status.HTTP_404_NOT_FOUND,
            )
        serializer = VoiceModelSerializer(voice_model)
        return Response({"status": "success", "data": serializer.data, "message": "조회 완료"})


class AvailableVoiceModelsView(APIView):
    """GET /api/v1/voices/available-models — 사용 가능한 모델 목록"""

    def get(self, request):
        models = get_available_voice_models(request.user)
        serializer = AvailableVoiceModelSerializer(models, many=True, context={'request': request})
        return Response({"status": "success", "data": serializer.data, "message": "조회 완료"})


class TTSView(APIView):
    """POST /api/v1/voices/tts — TTS 생성"""

    def post(self, request):
        serializer = TTSRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"status": "error", "error_code": "INVALID_INPUT", "message": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        asset = generate_tts(
            user=request.user,
            voice_model_id=str(serializer.validated_data['voice_model_id']),
            text=serializer.validated_data['text'],
            content_id=str(serializer.validated_data['content_id']) if serializer.validated_data.get('content_id') else None,
        )
        return Response(
            {"status": "success", "data": VoiceAssetSerializer(asset, context={'request': request}).data, "message": "TTS 생성 완료"},
            status=status.HTTP_201_CREATED,
        )


class VoicePermissionView(APIView):
    """
    POST   /api/v1/voices/my-model/permissions      — 권한 부여
    DELETE /api/v1/voices/my-model/permissions/{user_id} — 권한 해제
    """

    def post(self, request):
        serializer = GrantPermissionSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"status": "error", "error_code": "INVALID_INPUT", "message": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        grant_voice_permission(owner=request.user, target_user_id=str(serializer.validated_data['user_id']))
        return Response({"status": "success", "data": None, "message": "권한을 부여했습니다."}, status=status.HTTP_201_CREATED)

    def delete(self, request, user_id):
        revoke_voice_permission(owner=request.user, target_user_id=str(user_id))
        return Response({"status": "success", "data": None, "message": "권한을 해제했습니다."}, status=status.HTTP_200_OK)
