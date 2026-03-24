"""voices 비즈니스 로직"""
import uuid
import logging
from pathlib import Path

from django.conf import settings
from django.core.files.uploadedfile import InMemoryUploadedFile
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from integrations.elevenlabs import text_to_speech, ElevenLabsError
from .models import VoiceOrigin, VoiceModel, VoiceAsset, VoicePermission
from .tasks import train_voice_model_task

logger = logging.getLogger(__name__)

VOICE_ORIGINS_DIR = Path(settings.MEDIA_ROOT) / "voice_origins"
VOICE_ASSETS_DIR = Path(settings.MEDIA_ROOT) / "voice_assets"


def _ensure_dirs():
    VOICE_ORIGINS_DIR.mkdir(parents=True, exist_ok=True)
    VOICE_ASSETS_DIR.mkdir(parents=True, exist_ok=True)


def start_voice_training(*, user, files: list[InMemoryUploadedFile]) -> VoiceModel:
    """
    녹음 파일을 저장하고 ElevenLabs 학습을 비동기 시작합니다.
    - 유저당 VoiceModel 1개: 기존 모델이 있으면 재학습
    """
    _ensure_dirs()

    # VoiceOrigin 저장
    saved_paths = []
    for i, f in enumerate(files):
        file_name = f"{user.id}_{uuid.uuid4().hex}_{i}.webm"
        file_path = VOICE_ORIGINS_DIR / file_name
        with open(file_path, "wb") as dest:
            for chunk in f.chunks():
                dest.write(chunk)
        VoiceOrigin.objects.create(owner=user, file_path=str(file_path))
        saved_paths.append(str(file_path))

    # VoiceModel 생성 or 재사용
    voice_model, _ = VoiceModel.objects.get_or_create(owner=user)
    voice_model.status = VoiceModel.Status.PROCESSING
    voice_model.save(update_fields=["status", "updated_at"])

    # Celery 비동기 학습 요청
    voice_name = f"connectree_{user.id}"
    train_voice_model_task.delay(str(voice_model.id), saved_paths, voice_name)

    return voice_model


def generate_tts(*, user, voice_model_id: str, text: str, content_id: str | None = None) -> VoiceAsset:
    """
    선택한 음성 모델로 TTS를 생성하고 VoiceAsset을 반환합니다.
    """
    _ensure_dirs()

    # 모델 권한 확인
    try:
        voice_model = VoiceModel.objects.get(id=voice_model_id, status=VoiceModel.Status.READY)
    except VoiceModel.DoesNotExist:
        raise NotFound("사용 가능한 음성 모델을 찾을 수 없습니다.")

    is_owner = voice_model.owner_id == user.id
    has_permission = VoicePermission.objects.filter(voice_model=voice_model, user=user).exists()

    if not (is_owner or has_permission):
        raise PermissionDenied("이 음성 모델을 사용할 권한이 없습니다.")

    if not voice_model.elevenlabs_voice_id:
        raise ValidationError("음성 모델이 아직 준비되지 않았습니다.")

    # ElevenLabs TTS 호출
    try:
        audio_bytes = text_to_speech(voice_model.elevenlabs_voice_id, text)
    except ElevenLabsError as e:
        raise ValidationError(str(e))

    # 파일 저장
    file_name = f"{uuid.uuid4().hex}.mp3"
    file_path = VOICE_ASSETS_DIR / file_name
    with open(file_path, "wb") as f:
        f.write(audio_bytes)

    # Content 연결
    content = None
    if content_id:
        from contents.models import Content
        try:
            content = Content.objects.get(id=content_id)
            content.voice_url = f"/media/voice_assets/{file_name}"
            content.save(update_fields=["voice_url"])
        except Content.DoesNotExist:
            pass

    asset = VoiceAsset.objects.create(
        owner=user,
        voice_model=voice_model,
        content=content,
        text_input=text,
        file_path=str(file_path),
    )
    return asset


def grant_voice_permission(*, owner, target_user_id: str) -> VoicePermission:
    """내 VoiceModel 사용 권한을 특정 유저에게 부여합니다."""
    try:
        voice_model = VoiceModel.objects.get(owner=owner)
    except VoiceModel.DoesNotExist:
        raise NotFound("음성 모델이 없습니다.")

    from django.contrib.auth import get_user_model
    User = get_user_model()
    try:
        target_user = User.objects.get(id=target_user_id)
    except User.DoesNotExist:
        raise NotFound("대상 사용자를 찾을 수 없습니다.")

    if target_user == owner:
        raise ValidationError("자기 자신에게 권한을 부여할 수 없습니다.")

    permission, created = VoicePermission.objects.get_or_create(voice_model=voice_model, user=target_user)
    if not created:
        raise ValidationError("이미 권한이 부여된 사용자입니다.")
    return permission


def revoke_voice_permission(*, owner, target_user_id: str) -> None:
    """내 VoiceModel 사용 권한을 해제합니다."""
    try:
        voice_model = VoiceModel.objects.get(owner=owner)
    except VoiceModel.DoesNotExist:
        raise NotFound("음성 모델이 없습니다.")

    deleted, _ = VoicePermission.objects.filter(voice_model=voice_model, user_id=target_user_id).delete()
    if not deleted:
        raise NotFound("해당 권한이 존재하지 않습니다.")
