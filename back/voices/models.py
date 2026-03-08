import uuid
from django.db import models
from django.conf import settings

class VoiceAsset(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='voice_assets')
    file_url = models.CharField(max_length=255)
    file_hash = models.CharField(max_length=255)
    permissions = models.ManyToManyField(
        settings.AUTH_USER_MODEL, 
        through='VoicePermission', 
        related_name='permitted_voices'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'voice_assets'

class VoicePermission(models.Model):
    voice = models.ForeignKey(VoiceAsset, on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    granted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'voice_permissions'
        unique_together = ('voice', 'user')