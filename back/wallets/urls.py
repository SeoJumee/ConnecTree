from django.urls import path

from wallets.views import (
    PersonalTransferSendView,
    PersonalTransferUserOpView,
    WalletSigningMaterialView,
)


urlpatterns = [
    path("wallets/me/signing-material/", WalletSigningMaterialView.as_view(), name="wallet-signing-material"),
    path("wallets/transfer/user-op/", PersonalTransferUserOpView.as_view(), name="personal-transfer-user-op"),
    path("wallets/transfer/send/", PersonalTransferSendView.as_view(), name="personal-transfer-send"),
]
