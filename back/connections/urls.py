from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    ConnectionMemberListView,
    ConnectionViewSet,
    MemberLeaveView,
    MemberRemoveView,
    MemberRoleView,
)

router = DefaultRouter(trailing_slash=False)
router.register(r"connections", ConnectionViewSet, basename="connection")

urlpatterns = router.urls + [
    path("connections/<uuid:connection_id>/members", ConnectionMemberListView.as_view()),
    path("connections/<uuid:connection_id>/members/me", MemberLeaveView.as_view()),
    path("connections/<uuid:connection_id>/members/<uuid:user_id>/role", MemberRoleView.as_view()),
    path("connections/<uuid:connection_id>/members/<uuid:user_id>", MemberRemoveView.as_view()),
]
