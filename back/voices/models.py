import uuid
from django.db import models
from django.conf import settings


class VoiceOrigin(models.Model):
    """사용자가 학습용으로 녹음한 원본 음성 파일 (학습 세션당 11개)"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='voice_origins')
    file_path = models.CharField(max_length=500)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'voice_origins'


class VoiceModel(models.Model):
    """ElevenLabs에 학습된 AI 음성 모델 (유저당 1개)"""

    class Status(models.TextChoices):
        PROCESSING = 'PROCESSING', '학습 중'
        READY = 'READY', '사용 가능'
        FAILED = 'FAILED', '학습 실패'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='voice_model',
    )
    elevenlabs_voice_id = models.CharField(max_length=255, null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PROCESSING)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'voice_models'


class VoiceAsset(models.Model):
    """TTS로 생성된 음성 파일"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='voice_assets')
    voice_model = models.ForeignKey(VoiceModel, on_delete=models.SET_NULL, null=True, related_name='voice_assets')
    content = models.ForeignKey(
        'contents.Content',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='voice_asset',
    )
    text_input = models.TextField()
    file_path = models.CharField(max_length=500)
    duration_ms = models.PositiveIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'voice_assets'


class VoicePermission(models.Model):
    """다른 사용자의 VoiceModel 사용 권한"""
    voice_model = models.ForeignKey(VoiceModel, on_delete=models.CASCADE, related_name='permissions')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='voice_permissions')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'voice_permissions'
        unique_together = ('voice_model', 'user')
