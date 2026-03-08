import uuid
from django.db import models
from django.conf import settings

class ConnectionRole(models.TextChoices):
    ADMIN = 'ADMIN', '관리자'
    MEMBER = 'MEMBER', '멤버'
    OBSERVER = 'OBSERVER', '관찰자'

class Connection(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255, verbose_name="모임 명칭")
    members = models.ManyToManyField(
        settings.AUTH_USER_MODEL, 
        through='ConnectionMember', 
        related_name='connections'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'connections'

class ConnectionMember(models.Model):
    connection = models.ForeignKey(Connection, on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    role = models.CharField(max_length=20, choices=ConnectionRole.choices)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'connection_members'
        unique_together = ('connection', 'user')