from django.urls import path, include
from .views import (
    VaultListView, 
    VaultDetailView, 
    TransactionUserOpView, 
    TransactionProposeView, 
    TransactionApproveView,
    TransactionViewSet,
    VaultFilteredListView,
)

urlpatterns = [
    path('vaults/', VaultListView.as_view(), name='vault-list-create'),
    path('vaults/<uuid:vault_id>/', VaultDetailView.as_view(), name='vault-detail'),
    path('vaults/filter/', VaultFilteredListView.as_view(), name='vault-filter-list'),
    path('vaults/<uuid:vault_id>/user-op/', TransactionUserOpView.as_view(), name='transaction-user-op'),
    path('vaults/<uuid:vault_id>/propose/', TransactionProposeView.as_view(), name='transaction-propose'),
    path('vaults/transactions/<uuid:tx_id>/approve/', TransactionApproveView.as_view(), name='transaction-approve'),

    path('vaults/<uuid:vault_id>/transactions/', TransactionViewSet.as_view({'get': 'list'}), name='vault-transaction-list'),
]
