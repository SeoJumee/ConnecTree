import uuid
from django.db import models
from django.conf import settings

class WalletType(models.TextChoices):
    PERSONAL = 'PERSONAL', '개인'
    MULTISIG = 'MULTISIG', '공동'

class RoleType(models.TextChoices):
    OWNER = 'OWNER', '관리자'
    MEMBER = 'MEMBER', '일반 참여자'

class Wallet(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    wallet_address = models.CharField(max_length=255, unique=True, db_index=True)
    type = models.CharField(max_length=20, choices=WalletType.choices)
    salt = models.CharField(max_length=255)
    is_deployed = models.BooleanField(default=False)
    members = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        through='WalletMember',
        related_name='wallets'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'wallets'

class WalletMember(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    wallet = models.ForeignKey(Wallet, on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    signer_address = models.CharField(max_length=255)
    role = models.CharField(max_length=20, choices=RoleType.choices)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'wallet_members'
        unique_together = ('wallet', 'user')

class Network(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    network_name = models.CharField(max_length=255)
    chain_id = models.IntegerField(unique=True)
    native_symbol = models.CharField(max_length=50)
    rpc_url = models.CharField(max_length=255)
    explorer_url = models.CharField(max_length=255)
    is_testnet = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'networks'

class Relayer(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    relayer_address = models.CharField(max_length=255)
    network = models.ForeignKey(Network, on_delete=models.CASCADE)
    current_nonce = models.IntegerField()
    balance = models.DecimalField(max_digits=30, decimal_places=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'relayers'

class RelayerLog(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    transaction = models.ForeignKey('vaults.AssetTransaction', on_delete=models.CASCADE)
    relayer_address = models.CharField(max_length=255)
    relayer_nonce = models.IntegerField()
    gas_used = models.PositiveBigIntegerField()
    error_msg = models.TextField(null=True, blank=True)
    sent_at = models.DateTimeField()

    class Meta:
        db_table = 'relayer_logs'