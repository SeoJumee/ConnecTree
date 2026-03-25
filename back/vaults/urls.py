from django.urls import path
from .views import (
    VaultListView, 
    VaultDetailView, 
    TransactionProposeView, 
    TransactionApproveView
)

urlpatterns = [
    path('', VaultListView.as_view(), name='vault-list-create'),
    path('<uuid:vault_id>/', VaultDetailView.as_view(), name='vault-detail'),
    path('<uuid:vault_id>/propose/', TransactionProposeView.as_view(), name='transaction-propose'),
    path('transactions/<uuid:tx_id>/approve/', TransactionApproveView.as_view(), name='transaction-approve'),
]
