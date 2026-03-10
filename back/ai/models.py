import uuid
from django.db import models
from django.conf import settings

class Provider(models.TextChoices):
    GOOGLE_PHOTO = 'GOOGLE_PHOTO', 'GOOGLE_PHOTO'
    GOOGLE_CALENDAR = 'GOOGLE_CALENDAR', 'GOOGLE_CALENDAR'

class ExternalAccount(models.Model):

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODE, on_delete=models.CASCADE)
    provider = models.CharField(max_length=50, choices=Provider.choices)
    access_token = models.TextField()
    refresh_token = models.TextField()
    token_expiry = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

class ExternalEvent(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODE, on_delete=models.CASCADE)
    external_id = models.CharField(max_length=255)
    title = models.CharField(max_length=255)
    event_time = models.DateTimeField()
    raw_summary = models.TextField()
    is_analyzed = models.BooleanField(default=False)
    metadata = models.JSONField(null=True, blank=True)
    ai_model = models.CharField(max_length=255, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

class AiQuestion(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODE, on_delete=models.CASCADE)
    content = models.ForeignKey('contents.Content', on_delete=models.SET_NULL, null=True, blank=True)
    external_event = models.ForeignKey(ExternalEvent, on_delete=models.CASCADE)
    question_text = models.CharField(max_length=255)
    status = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    ai_model = models.CharField(max_length=255)

class MonthlyAiReport(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODE, on_delete=models.CASCADE)
    highlights = models.ForeignKey('RecordAiAnalysis', on_delete=models.SET_NULL, null=True, blank=True)
    year_month = models.DateTimeField()
    total_records = models.IntegerField()
    total_media = models.IntegerField()
    main_summary = models.TextField()
    ai_model = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

class RecordAiAnalysis(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    content_id = models.UUIDField() 
    sentiment_score = models.FloatField()
    keywords = models.JSONField()
    detected_info = models.JSONField()
    ai_model = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)