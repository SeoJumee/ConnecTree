"""voices 조회 로직"""
from django.db.models import QuerySet

from .models import VoiceModel, VoicePermission


def get_my_voice_model(user) -> VoiceModel | None:
    """내 VoiceModel 반환 (없으면 None)"""
    return VoiceModel.objects.filter(owner=user).first()


def get_available_voice_models(user) -> QuerySet:
    """
    TTS에 사용 가능한 모델 목록 반환:
    - 내 모델 (status=READY)
    - VoicePermission으로 허가된 타인 모델 (status=READY)
    """
    permitted_model_ids = VoicePermission.objects.filter(user=user).values_list('voice_model_id', flat=True)

    return (
        VoiceModel.objects.filter(status=VoiceModel.Status.READY)
        .filter(owner=user)
        | VoiceModel.objects.filter(status=VoiceModel.Status.READY, id__in=permitted_model_ids)
    ).select_related('owner').distinct()
