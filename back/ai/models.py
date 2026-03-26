import uuid

from django.conf import settings
from django.db import models


class ExternalAccount(models.Model):
    PROVIDER_CHOICES = [
        ("GOOGLE_CALENDAR", "Google Calendar"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="external_accounts",
    )
    provider = models.CharField(max_length=50, choices=PROVIDER_CHOICES)
    access_token = models.TextField()
    refresh_token = models.TextField(blank=True, null=True)
    token_expiry = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "external_accounts"
        unique_together = ("user", "provider")


class RandomQuestion(models.Model):
    CATEGORY_CHOICES = [
        ("DAILY", "Daily"),
        ("EMOTION", "Emotion"),
        ("RELATION", "Relation"),
        ("SCENE", "Scene"),
        ("REFLECTION", "Reflection"),
        ("SMALL_TALK", "Small Talk"),
    ]

    TONE_CHOICES = [
        ("SOFT", "Soft"),
        ("LIGHT", "Light"),
        ("WARM", "Warm"),
        ("CALM", "Calm"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES)
    question_text = models.TextField(unique=True)
    tone = models.CharField(max_length=20, choices=TONE_CHOICES, default="SOFT")
    is_active = models.BooleanField(default=True)
    priority = models.IntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "random_questions"
        ordering = ["id"]


class AIWritingSession(models.Model):
    SOURCE_TYPE_CHOICES = [
        ("ANNIVERSARY", "Anniversary"),
        ("EVENT", "Event"),
        ("RANDOM", "Random"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ai_writing_sessions",
    )
    content = models.ForeignKey(
        "contents.Content",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="ai_writing_sessions",
    )

    source_type = models.CharField(max_length=20, choices=SOURCE_TYPE_CHOICES)
    source_text = models.TextField(blank=True, default="")

    generated_opening_sentence = models.TextField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ai_writing_sessions"


class AIQuestion(models.Model):
    STATUS_CHOICES = [
        ("GENERATED", "Generated"),
        ("ANSWERED", "Answered"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(
        AIWritingSession,
        on_delete=models.CASCADE,
        related_name="questions",
    )
    question_order = models.PositiveSmallIntegerField(default=0)
    question_text = models.TextField()
    answer_text = models.TextField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="GENERATED")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ai_questions"
        ordering = ["question_order"]
        unique_together = ("session", "question_order")


class RecordAIAnalysis(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    content = models.OneToOneField(
        "contents.Content",
        on_delete=models.CASCADE,
        related_name="ai_analysis",
    )
    sentiment_score = models.FloatField(null=True, blank=True)
    primary_emotion = models.CharField(max_length=100, null=True, blank=True)
    keywords = models.JSONField(default=list)
    detected_info = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "record_ai_analyses"


class MonthlyAIReport(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="monthly_reports",
    )
    year_month = models.DateField()
    highlight_content = models.ForeignKey(
        "contents.Content",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="monthly_highlight_reports",
    )
    total_records = models.IntegerField(default=0)
    dominant_emotion = models.CharField(max_length=100, null=True, blank=True)
    dominant_topic = models.CharField(max_length=100, null=True, blank=True)
    key_person = models.CharField(max_length=100, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "monthly_ai_reports"
        unique_together = ("user", "year_month")