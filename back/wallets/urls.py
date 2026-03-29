from django.urls import path
from wallets.views import PersonalTransferUserOpView, PersonalTransferSendView, WalletInfoView

urlpatterns = [
    path('wallets/authorize/', WalletInfoView.as_view(), name='wallet-authorize'),
    path('wallets/transfer/user-op/', PersonalTransferUserOpView.as_view(), name='personal-transfer-user-op'),
    path('wallets/transfer/send/', PersonalTransferSendView.as_view(), name='personal-transfer-send'),
]
