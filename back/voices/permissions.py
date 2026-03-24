"""voices 권한"""
from rest_framework.permissions import BasePermission

from .models import VoiceModel


class IsVoiceModelOwner(BasePermission):
    """요청자가 VoiceModel의 소유자인지 확인"""

    def has_permission(self, request, _view):
        return VoiceModel.objects.filter(owner=request.user).exists()
