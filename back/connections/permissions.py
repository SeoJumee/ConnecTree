from rest_framework.permissions import BasePermission

from .models import ConnectionMember, ConnectionRole


def _get_connection_id(view):
    """ViewSet(pk)과 APIView(connection_id) 모두 처리."""
    return view.kwargs.get("connection_id") or view.kwargs.get("pk")


class IsConnectionMember(BasePermission):
    """해당 Connection의 멤버인 경우만 허용."""

    def has_permission(self, request, view):
        connection_id = _get_connection_id(view)
        if not connection_id:
            return False
        return ConnectionMember.objects.filter(
            connection_id=connection_id, user=request.user
        ).exists()


class IsConnectionAdmin(BasePermission):
    """해당 Connection에서 ADMIN 역할인 경우만 허용."""

    def has_permission(self, request, view):
        connection_id = _get_connection_id(view)
        if not connection_id:
            return False
        return ConnectionMember.objects.filter(
            connection_id=connection_id,
            user=request.user,
            role=ConnectionRole.ADMIN,
        ).exists()
