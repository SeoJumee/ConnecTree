import uuid
from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from contents import Content

class VoiceOrigin(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    file_url = models.CharField(max_length=255)
    duration_ms = models.PositiveIntegerField(default=0, validators=[
            MinValueValidator(1), 
            MaxValueValidator(180000)
        ])
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class VoiceModels(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    voice_origin = models.ForeignKey(Content, on_delete=models.CASCADE, related_name='voice_model')
    file_url = models.CharField(max_length=255)
    file_hash = models.CharField(max_length=255)
    ai_model = models.CharField(max_length=100)

    permissions = models.ManyToManyField(
        settings.AUTH_USER_MODEL, 
        through='VoicePermission', 
        related_name='permitted_voices'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'voice_models'

class VoiceAsset(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    content = models.ForeignKey(Content, on_delete=models.CASCADE, related_name='voice_asset')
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
    voice = models.ForeignKey(VoiceModels, on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'voice_permissions'
        unique_together = ('voice', 'user')