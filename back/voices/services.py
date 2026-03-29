"""voices business logic."""
import logging
import mimetypes
import uuid
import wave
import requests
import subprocess

from pathlib import Path
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import InMemoryUploadedFile
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from .audio_analysis import select_best_reference_origins
from .models import VoiceAsset, VoiceOrigin, VoicePermission, VoiceProfile

logger = logging.getLogger(__name__)

VOICE_SCRIPT_LIST = [
    # 파트1
    "오늘은 아침 공기가 생각보다 차갑게 느껴졌다.",
    "창문을 열자 밝은 햇살이 방 안으로 천천히 들어왔다.",
    "나는 물을 한 잔 마시고 조용히 하루를 시작했다.",
    "점심시간이 되자 배가 조금씩 고파지기 시작했다.",
    "오늘 만난 사람들의 표정이 유난히 뚜렷하게 기억난다.",
    "평소보다 조금 바빴지만 마음은 생각보다 안정적이었다.",
    "짧은 대화 하나가 하루의 분위기를 바꿔놓기도 한다.",
    "집으로 돌아오는 길에 하늘색이 참 예쁘다고 느꼈다.",
    "익숙한 음악을 들으니 마음이 조금 편안해졌다.",
    "오늘 하루는 평범했지만 이상하게 오래 기억에 남을 것 같다.",

    # 파트2
    "인공지능 기술은 우리 삶의 많은 부분을 변화시키고 있습니다.",
    "특히 음성 합성 기술의 발전 속도는 매우 놀랍습니다.",
    "텍스트를 입력하면 자연스러운 사람의 목소리로 읽어줍니다.",
    "대한민국의 수도는 서울이며, 다양한 문화가 공존하는 도시입니다.",
    "경제 성장률은 전년 대비 이 점 오 퍼센트 증가했습니다.",
    "환경 보호를 위해 일회용품 사용을 줄이는 것이 중요합니다.",
    "우주 탐사는 인류의 오랜 꿈이자 새로운 도전 과제입니다.",
    "역사적인 순간을 기록으로 남기는 일은 매우 가치 있는 작업입니다.",
    "규칙적인 운동과 균형 잡힌 식사는 건강의 기본입니다.",
    "예술은 감정을 표현하고 소통하는 강력한 수단입니다.",

    # 파트3
    "정말 그게 사실입니까?",
    "왜 그런 결정을 내리게 된 건지 궁금하네요.",
    "우와, 이거 진짜 맛있는데요!",
    "아이고, 깜짝이야! 갑자기 소리가 나서 놀랐어요.",
    "너무 슬퍼서 눈물이 날 것 같아요.",
    "앞으로 어떻게 해야 할지 막막하네요.",
    "해낼 수 있을 거라 믿습니다, 파이팅!",
    "그동안 정말 고생 많으셨습니다. 감사합니다.",
    "세상에, 벌써 시간이 이렇게 되었나요?",
    "조금만 더 일찍 알았더라면 좋았을 텐데 아쉽습니다.",

    # 파트4
    "내가 그린 기린 그림은 잘 그린 기린 그림이다.",
    "간장 공장 공장장은 강 공장장이고, 된장 공장 공장장은 공 공장장이다.",
    "철수 책상 철 책상, 창살 없는 방범창.",
    "제 연락처는 공일공, 일삼오칠에 이사육팔입니다.",
    "결제하실 금액은 칠만 팔천구백 원입니다.",
    "와이파이 비밀번호는 알파벳 대문자 에이로 시작합니다.",
    "스마트폰 배터리가 십오 퍼센트밖에 남지 않았어요.",
    "이번 프로젝트는 팀워크가 가장 핵심적인 요소입니다.",
    "데이터베이스 업데이트를 위해 잠시 서버를 점검하겠습니다.",
    "모든 준비가 끝났습니다. 이제 녹음을 종료하셔도 좋습니다."
]


VOICE_ORIGINS_DIR = Path(settings.MEDIA_ROOT) / "voice_origins"
VOICE_ASSETS_DIR = Path(settings.MEDIA_ROOT) / "voice_assets"


def _ensure_dirs():
    VOICE_ORIGINS_DIR.mkdir(parents=True, exist_ok=True)
    VOICE_ASSETS_DIR.mkdir(parents=True, exist_ok=True)


def _get_gptsovits_base_url() -> str:
    base_url = getattr(settings, "GPT_SOVITS_BASE_URL", "").rstrip("/")
    if not base_url:
        raise ValidationError("GPT_SOVITS_BASE_URL이 설정되어 있지 않습니다.")
    return base_url


def _guess_mime_type(file_path: Path) -> str:
    mime_type, _ = mimetypes.guess_type(str(file_path))
    return mime_type or "application/octet-stream"


def _get_audio_duration_ms(file_path: Path) -> int | None:
    """
    wav 파일 길이를 ms 단위로 계산.
    실패하면 None 반환.
    """
    try:
        with wave.open(str(file_path), "rb") as wav_file:
            frames = wav_file.getnframes()
            rate = wav_file.getframerate()
            if rate <= 0:
                return None
            duration_sec = frames / float(rate)
            return int(duration_sec * 1000)
    except Exception:
        return None


def _save_uploaded_recording(user, file_obj: InMemoryUploadedFile, index: int) -> str:
    suffix = Path(file_obj.name).suffix or ".webm"
    file_name = f"{user.id}_{uuid.uuid4().hex}_{index}{suffix}"
    file_path = VOICE_ORIGINS_DIR / file_name

    with open(file_path, "wb") as destination:
        for chunk in file_obj.chunks():
            destination.write(chunk)

    return str(file_path)


def _call_gptsovits_tts(*, reference_file_path: Path, prompt_text: str, text: str) -> bytes:
    """
    Django -> Colab TTS wrapper API 호출
    """
    base_url = _get_gptsovits_base_url()
    endpoint = f"{base_url}/tts-from-upload"

    data = {
        "text": text,
        "text_lang": "all_ko",
        "prompt_lang": "all_ko",
        "prompt_text": prompt_text,
        "text_split_method": "cut5",
        "batch_size": "1",
        "media_type": "wav",
        "streaming_mode": "false",
    }

    with open(reference_file_path, "rb") as ref_file:
        files = {
            "reference_audio": (
                reference_file_path.name,
                ref_file,
                _guess_mime_type(reference_file_path),
            )
        }

        try:
            response = requests.post(
                endpoint,
                data=data,
                files=files,
                timeout=getattr(settings, "GPT_SOVITS_TIMEOUT", 300),
            )
        except requests.RequestException as exc:
            logger.exception("GPT-SoVITS request failed. endpoint=%s", endpoint)
            raise ValidationError(f"GPT-SoVITS 서버 호출에 실패했습니다: {exc}")

    if response.status_code != 200:
        content_type = response.headers.get("content-type", "")
        detail = response.text
        if "application/json" in content_type:
            try:
                detail = response.json()
            except Exception:
                pass
        raise ValidationError(f"GPT-SoVITS 응답 오류: {detail}")

    content_type = response.headers.get("content-type", "")
    if "audio" not in content_type and "application/octet-stream" not in content_type:
        raise ValidationError("GPT-SoVITS 서버가 오디오 데이터를 반환하지 않았습니다.")

    return response.content


def convert_audio_to_wav(input_path: str) -> str:
    input_file = Path(input_path)
    output_path = str(input_file.with_suffix("")) + f"_{uuid.uuid4().hex}.wav"

    try:
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i", str(input_file),
                "-ar", "22050",
                "-ac", "1",
                output_path,
            ],
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        return output_path

    except subprocess.CalledProcessError as exc:
        error_message = exc.stderr.decode("utf-8", errors="ignore") if exc.stderr else str(exc)
        raise RuntimeError(f"ffmpeg 변환 실패: {error_message}") from exc


def start_voice_training(*, user, files):
    _ensure_dirs()

    if not files:
        raise ValidationError("녹음 파일을 첨부해 주세요.")

    if len(files) < 10:
        raise ValidationError("최소 10개의 녹음 파일이 필요합니다.")

    voice_profile, _ = VoiceProfile.objects.get_or_create(owner=user)

    old_origins = list(voice_profile.origins.all())
    for origin in old_origins:
        try:
            path = Path(origin.file_path)
            if path.exists():
                path.unlink()
        except Exception as exc:
            logger.warning("기존 음성 파일 삭제 실패: %s / %s", origin.file_path, exc)

    voice_profile.origins.all().delete()

    origins = []

    for idx, file in enumerate(files):
        transcript = VOICE_SCRIPT_LIST[idx] if idx < len(VOICE_SCRIPT_LIST) else ""

        original_file_name = f"{uuid.uuid4().hex}_{file.name}"
        original_save_path = VOICE_ORIGINS_DIR / original_file_name

        with open(original_save_path, "wb") as f:
            for chunk in file.chunks():
                f.write(chunk)

        final_file_path = str(original_save_path)

        try:
            converted_wav_path = convert_audio_to_wav(str(original_save_path))

            try:
                if original_save_path.exists():
                    original_save_path.unlink()
            except Exception as exc:
                logger.warning("원본 음성 파일 삭제 실패: %s / %s", original_save_path, exc)

            final_file_path = converted_wav_path

        except Exception as exc:
            logger.warning(
                "음성 wav 변환 실패: user=%s, path=%s, error=%s",
                user.id,
                original_save_path,
                exc,
            )
            final_file_path = str(original_save_path)

        origin = VoiceOrigin.objects.create(
            profile=voice_profile,
            owner=user,
            file_path=final_file_path,
            transcript=transcript,
            status=VoiceOrigin.Status.UPLOADED,
        )
        origins.append(origin)

    select_best_reference_origins(voice_profile)
    return voice_profile


def generate_tts(*, user, voice_profile_id: str, text: str, content_id: str | None = None) -> VoiceAsset:
    try:
        voice_profile = VoiceProfile.objects.get(
            id=voice_profile_id,
            status=VoiceProfile.Status.READY,
        )
    except VoiceProfile.DoesNotExist:
        raise NotFound("사용 가능한 음성 프로필을 찾을 수 없습니다.")

    is_owner = voice_profile.owner_id == user.id
    has_permission = VoicePermission.objects.filter(
        voice_profile=voice_profile,
        user=user,
    ).exists()

    if not (is_owner or has_permission):
        raise PermissionDenied("이 음성 프로필을 사용할 권한이 없습니다.")

    reference_origin = voice_profile.representative_origin
    if not reference_origin:
        raise ValidationError("대표 reference 음성이 아직 준비되지 않았습니다.")

    prompt_text = (reference_origin.transcript or "").strip()
    if not prompt_text:
        raise ValidationError("대표 reference 음성의 transcript가 없습니다. 음성을 다시 업로드해 주세요.")

    clean_text = text.strip()
    if not clean_text:
        raise ValidationError("읽을 문장을 입력해 주세요.")

    existing_asset = VoiceAsset.objects.filter(
        owner=user,
        voice_profile=voice_profile,
        text_input=clean_text,
    ).order_by("-created_at").first()

    if existing_asset:
        return existing_asset

    _ensure_dirs()

    reference_file_path = Path(reference_origin.file_path)
    if not reference_file_path.exists():
        raise ValidationError("대표 reference 음성 파일을 찾을 수 없습니다.")

    audio_bytes = _call_gptsovits_tts(
        reference_file_path=reference_file_path,
        prompt_text=prompt_text,
        text=clean_text,
    )

    file_name = f"{uuid.uuid4().hex}.wav"
    file_path = VOICE_ASSETS_DIR / file_name

    with open(file_path, "wb") as f:
        f.write(audio_bytes)

    duration_ms = _get_audio_duration_ms(file_path)

    content = None
    if content_id:
        from contents.models import Content

        try:
            content = Content.objects.get(id=content_id)
            if hasattr(content, "voice_url"):
                content.voice_url = f"/media/voice_assets/{file_name}"
                content.save(update_fields=["voice_url"])
        except Content.DoesNotExist:
            content = None

    voice_asset = VoiceAsset.objects.create(
        owner=user,
        voice_profile=voice_profile,
        reference_origin=reference_origin,
        content=content,
        text_input=clean_text,
        file_path=str(file_path),
        duration_ms=duration_ms,
    )

    return voice_asset


def generate_tts_stream(*, user, voice_profile_id: str, text: str) -> bytes:
    """파일/DB 저장 없이 TTS 오디오 바이트만 반환 (임시 재생용)."""
    try:
        voice_profile = VoiceProfile.objects.get(
            id=voice_profile_id,
            status=VoiceProfile.Status.READY,
        )
    except VoiceProfile.DoesNotExist:
        raise NotFound("사용 가능한 음성 프로필을 찾을 수 없습니다.")

    is_owner = voice_profile.owner_id == user.id
    has_permission = VoicePermission.objects.filter(
        voice_profile=voice_profile,
        user=user,
    ).exists()

    if not (is_owner or has_permission):
        raise PermissionDenied("이 음성 프로필을 사용할 권한이 없습니다.")

    reference_origin = voice_profile.representative_origin
    if not reference_origin:
        raise ValidationError("대표 reference 음성이 아직 준비되지 않았습니다.")

    prompt_text = (reference_origin.transcript or "").strip()
    if not prompt_text:
        raise ValidationError("대표 reference 음성의 transcript가 없습니다.")

    clean_text = text.strip()
    if not clean_text:
        raise ValidationError("읽을 문장을 입력해 주세요.")

    reference_file_path = Path(reference_origin.file_path)
    if not reference_file_path.exists():
        raise ValidationError("대표 reference 음성 파일을 찾을 수 없습니다.")

    return _call_gptsovits_tts(
        reference_file_path=reference_file_path,
        prompt_text=prompt_text,
        text=clean_text,
    )


def generate_tts_stream_by_author(*, author, text: str) -> bytes:
    """글 작성자의 VoiceProfile로 TTS 생성 (저장 없음)."""
    try:
        voice_profile = VoiceProfile.objects.get(
            owner=author,
            status=VoiceProfile.Status.READY,
        )
    except VoiceProfile.DoesNotExist:
        raise NotFound("작성자의 음성 프로필이 없습니다.")

    reference_origin = voice_profile.representative_origin
    if not reference_origin:
        raise ValidationError("작성자의 대표 reference 음성이 준비되지 않았습니다.")

    prompt_text = (reference_origin.transcript or "").strip()
    if not prompt_text:
        raise ValidationError("대표 reference 음성의 transcript가 없습니다.")

    clean_text = text.strip()
    if not clean_text:
        raise ValidationError("읽을 문장을 입력해 주세요.")

    reference_file_path = Path(reference_origin.file_path)
    if not reference_file_path.exists():
        raise ValidationError("대표 reference 음성 파일을 찾을 수 없습니다.")

    return _call_gptsovits_tts(
        reference_file_path=reference_file_path,
        prompt_text=prompt_text,
        text=clean_text,
    )


def grant_voice_permission(*, owner, target_user_id: str) -> VoicePermission:
    """Grant access to the owner's VoiceProfile."""
    try:
        voice_profile = VoiceProfile.objects.get(owner=owner)
    except VoiceProfile.DoesNotExist:
        raise NotFound("음성 프로필이 없습니다.")

    user_model = get_user_model()
    try:
        target_user = user_model.objects.get(id=target_user_id)
    except user_model.DoesNotExist:
        raise NotFound("대상 사용자를 찾을 수 없습니다.")

    if target_user == owner:
        raise ValidationError("자기 자신에게 권한을 부여할 수 없습니다.")

    permission, created = VoicePermission.objects.get_or_create(
        voice_profile=voice_profile,
        user=target_user,
    )
    if not created:
        raise ValidationError("이미 권한이 부여된 사용자입니다.")

    return permission


def revoke_voice_permission(*, owner, target_user_id: str) -> None:
    """Revoke access to the owner's VoiceProfile."""
    try:
        voice_profile = VoiceProfile.objects.get(owner=owner)
    except VoiceProfile.DoesNotExist:
        raise NotFound("음성 프로필이 없습니다.")

    deleted, _ = VoicePermission.objects.filter(
        voice_profile=voice_profile,
        user_id=target_user_id,
    ).delete()
    if not deleted:
        raise NotFound("해당 권한이 존재하지 않습니다.")
