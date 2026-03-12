import uuid
from django.db import models
from django.conf import settings


class ExternalProvider(models.TextChoices):
    GOOGLE_PHOTO = 'GOOGLE_PHOTO', '구글 포토'
    GOOGLE_CALENDAR = 'GOOGLE_CALENDAR', '구글 캘린더'


class ExternalAccount(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='external_accounts')
    provider = models.CharField(max_length=30, choices=ExternalProvider.choices)
    access_token = models.TextField()
    refresh_token = models.TextField()
    token_expiry = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'external_accounts'
        unique_together = ('user', 'provider')


class ExternalEvent(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='external_events')
    external_id = models.CharField(max_length=255, db_index=True)
    title = models.CharField(max_length=255)
    event_time = models.DateTimeField(db_index=True)
    raw_summary = models.TextField(null=True, blank=True)
    is_analyzed = models.BooleanField(default=False)
    metadata = models.JSONField(null=True, blank=True)
    ai_model = models.CharField(max_length=100, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'external_events'
        unique_together = ('user', 'external_id')
