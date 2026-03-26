from django.urls import path, include
from .views import (
    VaultListView, 
    VaultDetailView, 
    TransactionProposeView, 
    TransactionApproveView,
    TransactionViewSet
)

urlpatterns = [
    path('vaults/', VaultListView.as_view(), name='vault-list-create'),
    path('vaults/<uuid:vault_id>/', VaultDetailView.as_view(), name='vault-detail'),
    
    path('vaults/<uuid:vault_id>/propose/', TransactionProposeView.as_view(), name='transaction-propose'),
    path('vaults/transactions/<uuid:tx_id>/approve/', TransactionApproveView.as_view(), name='transaction-approve'),

    path('vaults/<uuid:vault_id>/transactions/', TransactionViewSet.as_view({'get': 'list'}), name='vault-transaction-list'),
]
