import uuid
from django.db import models
from django.conf import settings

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