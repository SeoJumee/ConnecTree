import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, verbose_name="이메일 주소")
    nickname = models.CharField(max_length=255, verbose_name="사용자 이름")
    profile_image = models.ImageField(upload_to='profiles/', null=True, blank=True, verbose_name="프로필 이미지")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'users'
