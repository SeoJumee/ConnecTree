from django.urls import path
from wallets.views import AuthorizeView

urlpatterns = [
    path('wallets/authorize/', AuthorizeView.as_view(), name='wallet-authorize'),
]
