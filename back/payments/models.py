import uuid
from django.db import models
from django.conf import settings

class PaymentStatus(models.TextChoices):
    WAITING = 'WAITING', '대기'
    PAID = 'PAID', '결제 완료'
    MINTING = 'MINTING', '민팅 중'
    COMPLETED = 'COMPLETED', '완료'
    FAILED = 'FAILED', '실패'

class PaymentRequest(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='payment_requests')
    virtual_account = models.CharField(max_length=255)
    amount = models.DecimalField(max_digits=20, decimal_places=2)
    status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.WAITING)
    mint_tx_hash = models.CharField(max_length=255, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'payment_requests'