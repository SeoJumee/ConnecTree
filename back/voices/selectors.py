"""voices 조회 로직"""
from django.db.models import QuerySet

from .models import VoiceProfile, VoicePermission


def get_my_voice_profile(user) -> VoiceProfile | None:
    """내 VoiceProfile 반환 (없으면 None)"""
    return VoiceProfile.objects.filter(owner=user).first()


def get_available_voice_profiles(user) -> QuerySet:
    """
    TTS에 사용 가능한 프로필 목록 반환:
    - 내 프로필 (status=READY)
    - VoicePermission으로 허가된 타인 프로필 (status=READY)
    """
    permitted_profile_ids = VoicePermission.objects.filter(user=user).values_list(
        "voice_profile_id",
        flat=True,
    )

    return (
        VoiceProfile.objects.filter(status=VoiceProfile.Status.READY, owner=user)
        | VoiceProfile.objects.filter(status=VoiceProfile.Status.READY, id__in=permitted_profile_ids)
    ).select_related("owner", "representative_origin").distinct()