from rest_framework.routers import DefaultRouter

from .views import ContentViewSet

router = DefaultRouter(trailing_slash=False)
router.register(r"contents", ContentViewSet, basename="content")

urlpatterns = router.urls
