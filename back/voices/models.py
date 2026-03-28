import uuid
from django.conf import settings
from django.db import models


class VoiceProfile(models.Model):
    """사용자별 TTS 음성 프로필"""

    class Status(models.TextChoices):
        INCOMPLETE = "INCOMPLETE", "준비 중"
        READY = "READY", "사용 가능"
        FAILED = "FAILED", "실패"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="voice_profile",
    )
    representative_origin = models.ForeignKey(
        "VoiceOrigin",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="representative_for_profiles",
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.INCOMPLETE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "voice_profiles"

    def __str__(self):
        return f"VoiceProfile(owner={self.owner_id}, status={self.status})"


class VoiceOrigin(models.Model):
    """사용자가 업로드한 원본 음성 파일 (reference 후보)"""

    class Status(models.TextChoices):
        UPLOADED = "UPLOADED", "업로드됨"
        ANALYZED = "ANALYZED", "분석 완료"
        REJECTED = "REJECTED", "제외됨"
        SELECTED = "SELECTED", "선택됨"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    profile = models.ForeignKey(
        VoiceProfile,
        on_delete=models.CASCADE,
        related_name="origins",
    )
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="voice_origins",
    )

    file_path = models.CharField(max_length=500)
    transcript = models.TextField(blank=True, default="")

    duration_sec = models.FloatField(default=0.0)
    silence_ratio = models.FloatField(default=0.0)
    quality_score = models.FloatField(default=0.0)

    is_selected_reference = models.BooleanField(default=False)
    reference_rank = models.PositiveIntegerField(null=True, blank=True)

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.UPLOADED,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "voice_origins"
        ordering = ["reference_rank", "-quality_score", "created_at"]

    def __str__(self):
        return (
            f"VoiceOrigin(id={self.id}, owner={self.owner_id}, "
            f"score={self.quality_score}, selected={self.is_selected_reference})"
        )


class VoiceAsset(models.Model):
    """TTS로 생성된 결과 음성 파일"""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="voice_assets",
    )
    voice_profile = models.ForeignKey(
        VoiceProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="voice_assets",
    )
    reference_origin = models.ForeignKey(
        VoiceOrigin,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="generated_voice_assets",
    )
    content = models.ForeignKey(
        "contents.Content",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="voice_asset",
    )

    text_input = models.TextField()
    file_path = models.CharField(max_length=500)
    duration_ms = models.PositiveIntegerField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "voice_assets"

    def __str__(self):
        return f"VoiceAsset(id={self.id}, owner={self.owner_id})"


class VoicePermission(models.Model):
    """다른 사용자의 VoiceProfile 사용 권한"""

    voice_profile = models.ForeignKey(
        VoiceProfile,
        on_delete=models.CASCADE,
        related_name="permissions",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="voice_permissions",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "voice_permissions"
        unique_together = ("voice_profile", "user")

    def __str__(self):
        return f"VoicePermission(profile={self.voice_profile_id}, user={self.user_id})"