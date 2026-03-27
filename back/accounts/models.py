import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser


class TreeColor(models.TextChoices):
    GREEN  = 'green',  '초록'
    BLUE   = 'blue',   '파랑'
    RED    = 'red',    '빨강'
    YELLOW = 'yellow', '노랑'
    PURPLE = 'purple', '보라'
    ORANGE = 'orange', '주황'
    NAVY   = 'navy',   '남색'
    PINK   = 'pink',   '분홍'


class User(AbstractUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, verbose_name="이메일 주소")
    nickname = models.CharField(max_length=255, verbose_name="사용자 이름")
    profile_image = models.ImageField(upload_to='profiles/', null=True, blank=True, verbose_name="프로필 이미지")
    tree_type = models.IntegerField(default=1, verbose_name="나무 종류")
    tree_color = models.CharField(max_length=10, choices=TreeColor.choices, default=TreeColor.GREEN, verbose_name="나무 색")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'users'


class SocialToken(models.Model):
    class Provider(models.TextChoices):
        GOOGLE = 'google', 'Google'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='social_tokens'
    )
    provider = models.CharField(max_length=30, choices=Provider.choices)
    access_token = models.TextField()
    refresh_token = models.TextField(blank=True, default='')
    scope = models.TextField(blank=True, default='')
    expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'social_tokens'
        constraints = [
            models.UniqueConstraint(fields=['user', 'provider'], name='unique_user_provider_social_token')
        ]