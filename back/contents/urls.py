from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import ContentViewSet, NFTGenerateView, NFTMintView

router = DefaultRouter()
router.register(r"contents", ContentViewSet, basename="content")

urlpatterns = router.urls + [
    path("contents/nft/generate/", NFTGenerateView.as_view(), name="nft-generate"),
    path("contents/nft/mint/", NFTMintView.as_view(), name="nft-mint"),
]
