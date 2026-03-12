import uuid
from django.db import models
from django.conf import settings


class AIQuestion(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='ai_questions')
    content = models.ForeignKey('contents.Content', on_delete=models.SET_NULL, null=True, blank=True, related_name='ai_questions')
    external_event = models.ForeignKey('external_accounts.ExternalEvent', on_delete=models.SET_NULL, null=True, blank=True)
    question_text = models.CharField(max_length=500)
    is_answered = models.BooleanField(default=False)
    ai_model = models.CharField(max_length=100, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ai_questions'


class MonthlyAIReport(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='monthly_reports')
    year_month = models.DateField()
    total_records = models.IntegerField(default=0)
    total_media = models.IntegerField(default=0)
    main_summary = models.TextField(null=True, blank=True)
    ai_model = models.CharField(max_length=100, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'monthly_ai_reports'
        unique_together = ('user', 'year_month')


class RecordAIAnalysis(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    content = models.ForeignKey('contents.Content', on_delete=models.CASCADE, related_name='ai_analyses')
    sentiment_score = models.FloatField(null=True, blank=True)
    keywords = models.JSONField(default=list)
    detected_info = models.JSONField(default=dict)
    ai_model = models.CharField(max_length=100, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'record_ai_analyses'
