"""voices permissions."""
from rest_framework.permissions import BasePermission

from .models import VoiceProfile


class IsVoiceProfileOwner(BasePermission):
    """Check whether the requester owns a voice profile."""

    def has_permission(self, request, _view):
        return VoiceProfile.objects.filter(owner=request.user).exists()
