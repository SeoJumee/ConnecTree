import uuid
from django.db import models
from django.conf import settings

class ContentType(models.TextChoices):
    RECORD = 'RECORD', '기록'
    MESSAGE = 'MESSAGE', '메시지'
    CAPSULE = 'CAPSULE', '타임캡슐'
    NFT = 'NFT', 'NFT'

class ContentStatus(models.TextChoices):
    ACTIVE = 'ACTIVE', '활성'
    LOCKED = 'LOCKED', '잠금'
    DELETED = 'DELETED', '삭제'

class SyncStatus(models.TextChoices):
    PENDING = 'PENDING', '대기'
    SYNCED = 'SYNCED', '동기화됨'
    FAILED = 'FAILED', '실패'

class ContentRole(models.TextChoices):
    OWNER = 'OWNER', '소유자'

class ContentVisibility(models.TextChoices):
    PUBLIC = 'PUBLIC', '전체공개'
    PRIVATE = 'PRIVATE', '비공개'
    RELATIONSHIP = 'RELATIONSHIP', '관계공개'
    SPECIFIC = 'SPECIFIC', '특정공개'

class ContentVisibility(models.TextChoices):
    PUBLIC = 'PUBLIC', '전체공개'
    PRIVATE = 'PRIVATE', '비공개'
    RELATIONSHIP = 'RELATIONSHIP', '모임공개'
    SPECIFIC = 'SPECIFIC', '특정공개'

class TokenStatus(models.TextChoices):
    DRAFT = 'DRAFT', '임시 저장'
    READY = 'READY', '발행 대기'
    MINTED = 'MINTED', '발행 완료'

class Content(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='authored_contents')
    connection = models.ForeignKey(
        'connections.Connection', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='contents'
    )
    type = models.CharField(max_length=20, choices=ContentType.choices)
    title = models.CharField(max_length=100)
    cid = models.CharField(max_length=255, db_index=True)
    body_md = models.TextField()
    voice_url = models.CharField(max_length=255, null=True, blank=True)
    visibility = models.CharField(max_length=20, choices=ContentVisibility.choices, default=ContentVisibility.PUBLIC)
    status = models.CharField(max_length=20, choices=ContentStatus.choices, default=ContentStatus.ACTIVE)
    open_at = models.DateTimeField(null=True, blank=True)
    merkle_root = models.CharField(max_length=255, null=True, blank=True)
    onchain_sync_status = models.CharField(max_length=20, choices=SyncStatus.choices, default=SyncStatus.PENDING)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'contents'

class Media(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    file_url = models.CharField(max_length=255)
    file_hash = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'media'

class ContentMediaMapping(models.Model):
    content = models.ForeignKey(Content, on_delete=models.CASCADE)
    media = models.ForeignKey(Media, on_delete=models.CASCADE)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = 'content_media_mappings'
        unique_together = ('content', 'media')

class ContentPermission(models.Model):
    content = models.ForeignKey(Content, on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    role = models.CharField(max_length=20, choices=ContentRole.choices)

    class Meta:
        db_table = 'content_permissions'
        unique_together = ('content', 'user', 'role')

class ContentReadLog(models.Model):
    content = models.ForeignKey(Content, on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    is_favorited = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'content_read_logs'
        unique_together = ('content', 'user')

class ValueTokenStatus(models.TextChoices):
    DRAFT = 'DRAFT', '초안'
    READY = 'READY', '준비 완료'
    MINTED = 'MINTED', '민팅 완료'


class ValueToken(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='value_tokens')
    vault = models.ForeignKey('vaults.Vault', on_delete=models.SET_NULL, null=True, blank=True, related_name='value_tokens')
    content = models.ForeignKey(Content, on_delete=models.CASCADE, related_name='tokens')
    nft_token_id = models.CharField(max_length=255, db_index=True, null=True, blank=True)
    contract_address = models.CharField(max_length=255, null=True, blank=True)
    ai_summary = models.TextField(blank=True, default='')
    status = models.CharField(max_length=20, choices=ValueTokenStatus.choices, default=ValueTokenStatus.DRAFT)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'value_tokens'