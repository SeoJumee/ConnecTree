from rest_framework.permissions import BasePermission

from .models import ContentPermission, ContentRole


class IsContentOwner(BasePermission):
    """콘텐츠 수정/삭제: ContentPermission OWNER만 허용."""

    message = "OWNER 권한이 필요합니다."

    def has_object_permission(self, request, view, obj):
        return ContentPermission.objects.filter(
            content=obj,
            user=request.user,
            role=ContentRole.OWNER,
        ).exists()
