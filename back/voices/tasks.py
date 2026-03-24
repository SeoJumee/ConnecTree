"""Celery 비동기 태스크: ElevenLabs 음성 모델 학습"""
import logging

from celery import shared_task

from integrations.elevenlabs import add_voice, delete_voice, ElevenLabsError

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3, default_retry_delay=10)
def train_voice_model_task(self, voice_model_id: str, file_paths: list[str], voice_name: str):
    """
    ElevenLabs에 음성 모델 학습을 요청하고 결과를 VoiceModel에 저장합니다.
    - 기존 elevenlabs_voice_id가 있으면 먼저 삭제 후 재등록
    """
    from voices.models import VoiceModel

    try:
        voice_model = VoiceModel.objects.get(id=voice_model_id)
    except VoiceModel.DoesNotExist:
        logger.error(f"VoiceModel {voice_model_id} not found")
        return

    # 기존 ElevenLabs 모델 삭제 (재학습)
    if voice_model.elevenlabs_voice_id:
        try:
            delete_voice(voice_model.elevenlabs_voice_id)
        except ElevenLabsError as e:
            logger.warning(f"기존 ElevenLabs 모델 삭제 실패 (무시): {e}")

    try:
        voice_id = add_voice(name=voice_name, file_paths=file_paths)
        voice_model.elevenlabs_voice_id = voice_id
        voice_model.status = VoiceModel.Status.READY
        voice_model.save(update_fields=['elevenlabs_voice_id', 'status', 'updated_at'])
        logger.info(f"VoiceModel {voice_model_id} 학습 완료: voice_id={voice_id}")
    except ElevenLabsError as e:
        logger.error(f"VoiceModel {voice_model_id} 학습 실패: {e}")
        voice_model.status = VoiceModel.Status.FAILED
        voice_model.save(update_fields=['status', 'updated_at'])
    except Exception as exc:
        logger.error(f"VoiceModel {voice_model_id} 학습 중 예외: {exc}")
        try:
            raise self.retry(exc=exc)
        except self.MaxRetriesExceededError:
            voice_model.status = VoiceModel.Status.FAILED
            voice_model.save(update_fields=['status', 'updated_at'])
