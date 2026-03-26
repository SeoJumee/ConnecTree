import uuid
from django.db import models
from django.conf import settings
from django.contrib.contenttypes.fields import GenericRelation

class VaultStatus(models.TextChoices):
    ACTIVE = 'ACTIVE', '활성'
    FROZEN = 'FROZEN', '동결'
    CLOSED = 'CLOSED', '폐쇄'

class VaultRole(models.TextChoices):
    ADMIN = 'ADMIN', '설정 변경 가능'
    MEMBER = 'MEMBER', '서명만 가능'

class TransactionType(models.TextChoices):
    INCOME = 'INCOME', '입금'
    EXPENSE = 'EXPENSE', '출금'
    TERMINATE = 'TERMINATE', '해지'

class TransactionStatus(models.TextChoices):
    PENDING = 'PENDING', '승인 대기'
    READY = 'READY', '정족수 충족'
    RELAYING = 'RELAYING', '전송 중'
    SUCCESS = 'SUCCESS', '성공'
    FAILED = 'FAILED', '실패'

class AssetAccount(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    network = models.ForeignKey("relayer.Network", on_delete=models.CASCADE)
    wallet = models.ForeignKey("wallets.Wallet", on_delete=models.CASCADE, related_name='assets')
    balance = models.DecimalField(max_digits=30, decimal_places=18, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    last_synced_block = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'asset_accounts'

class Vault(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    asset = models.ForeignKey(AssetAccount, on_delete=models.CASCADE, related_name='vaults', null=True, blank=True)
    connection = models.ForeignKey('connections.Connection', on_delete=models.CASCADE, related_name='vaults')
    vault_name = models.CharField(max_length=255)
    vault_address = models.CharField(max_length=255, db_index=True)
    total_signers = models.IntegerField()
    threshold = models.IntegerField()
    vault_status = models.CharField(max_length=20, choices=VaultStatus.choices, default=VaultStatus.ACTIVE)
    target_date = models.DateTimeField(null=True, blank=True)
    target_amount = models.DecimalField(max_digits=30, decimal_places=18, null=True, blank=True)

    class Meta:
        db_table = 'vaults'

class VaultMember(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    vault = models.ForeignKey(Vault, on_delete=models.CASCADE, related_name='members')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    role = models.CharField(max_length=20, choices=VaultRole.choices)
    joined_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        db_table = 'vault_members'
        unique_together = ('vault', 'user')

class AssetTransaction(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    account = models.ForeignKey(AssetAccount, on_delete=models.CASCADE)
    to_address = models.CharField(max_length=255)
    amount = models.DecimalField(max_digits=30, decimal_places=0)
    nonce = models.IntegerField()
    type = models.CharField(max_length=20, choices=TransactionType.choices)
    status = models.CharField(max_length=20, choices=TransactionStatus.choices, default=TransactionStatus.PENDING)
    user_op_data = models.JSONField(null=True, blank=True)
    tx_hash = models.CharField(max_length=255, null=True, blank=True)
    description = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    relayer_logs = GenericRelation('relayer.RelayerLog', related_query_name='asset_transaction')

    class Meta:
        db_table = 'vault_transactions'

class VaultDetail(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    transaction = models.ForeignKey(AssetTransaction, on_delete=models.CASCADE)
    vault = models.ForeignKey(Vault, on_delete=models.CASCADE, related_name='detail')
    proposer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    call_data = models.TextField()
    safe_tx_hash = models.CharField(max_length=255)

    class Meta:
        db_table = 'vault_details'

class TransactionApproval(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    transaction = models.ForeignKey(AssetTransaction, on_delete=models.CASCADE, related_name='approvals')
    member = models.ForeignKey(VaultMember, on_delete=models.CASCADE)
    signature = models.TextField()
    is_approved = models.BooleanField(default=True)
    comment = models.CharField(max_length=255, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'transaction_approvals'
