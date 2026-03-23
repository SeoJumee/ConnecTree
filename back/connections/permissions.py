from rest_framework.permissions import BasePermission

from .models import ConnectionMember, ConnectionRole


class IsConnectionMember(BasePermission):
    """해당 Connection의 멤버인 경우만 허용."""

    def has_permission(self, request, view):
        connection_id = view.kwargs.get("connection_id")
        if not connection_id:
            return False
        return ConnectionMember.objects.filter(
            connection_id=connection_id, user=request.user
        ).exists()


class IsConnectionAdmin(BasePermission):
    """해당 Connection에서 ADMIN 역할인 경우만 허용."""

    def has_permission(self, request, view):
        connection_id = view.kwargs.get("connection_id")
        if not connection_id:
            return False
        return ConnectionMember.objects.filter(
            connection_id=connection_id,
            user=request.user,
            role=ConnectionRole.ADMIN,
        ).exists()
