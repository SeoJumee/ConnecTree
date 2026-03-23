import uuid
from django.db import models
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType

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
    
    # GenericForeignKey Setup (Made nullable for flexibility)
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE, null=True, blank=True)
    object_id = models.UUIDField(null=True, blank=True)
    content_object = GenericForeignKey('content_type', 'object_id')

    # Relayer reference
    relayer = models.ForeignKey(Relayer, on_delete=models.CASCADE, related_name='logs')
    
    # AA Bundler and On-chain Identifiers
    user_op_hash = models.CharField(max_length=255, null=True, blank=True, db_index=True)
    tx_hash = models.CharField(max_length=255, null=True, blank=True, db_index=True)

    relayer_nonce = models.IntegerField()
    gas_used = models.PositiveBigIntegerField()
    error_msg = models.TextField(null=True, blank=True)
    sent_at = models.DateTimeField()

    class Meta:
        db_table = 'relayer_logs'
        indexes = [
            models.Index(fields=["content_type", "object_id"]),
        ]