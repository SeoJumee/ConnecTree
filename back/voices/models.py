import uuid
from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator


class VoiceOrigin(models.Model):
    """사용자가 녹음한 원본 음성 데이터"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='voice_origins')
    file_url = models.CharField(max_length=500)
    duration = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'voice_origins'


class VoiceModel(models.Model):
    """AI 학습된 음성 모델"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    voice_origin = models.ForeignKey(VoiceOrigin, on_delete=models.CASCADE, related_name='voice_models')
    file_url = models.CharField(max_length=500)
    file_hash = models.CharField(max_length=255)
    ai_model = models.CharField(max_length=100, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'voice_models'


class VoiceAsset(models.Model):
    """콘텐츠에 첨부된 음성 파일"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    content = models.ForeignKey('contents.Content', on_delete=models.CASCADE, related_name='voice_assets')
    file_url = models.CharField(max_length=500)
    file_hash = models.CharField(max_length=255)
    duration = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'voice_models'

class VoiceAsset(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    content = models.ForeignKey('contents.Content', on_delete=models.CASCADE, related_name='voice_asset')
    file_url = models.CharField(max_length=255)
    file_hash = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    duration_ms = models.PositiveIntegerField(default=0, validators=[
            MinValueValidator(1), 
            MaxValueValidator(1800000)
        ])
    class Meta:
        db_table = 'voice_assets'


class VoicePermission(models.Model):
<<<<<<< HEAD
    voice = models.ForeignKey(VoiceModels, on_delete=models.CASCADE)
=======
    """VoiceModel 사용 권한"""
    voice_model = models.ForeignKey(VoiceModel, on_delete=models.CASCADE, related_name='permissions')
>>>>>>> be
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'voice_permissions'
        unique_together = ('voice_model', 'user')
