"""voices 시리얼라이저"""
import os
from rest_framework import serializers

from .models import VoiceProfile, VoiceAsset


class VoiceProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = VoiceProfile
        fields = ["id", "status", "created_at", "updated_at"]


class AvailableVoiceProfileSerializer(serializers.ModelSerializer):
    owner_nickname = serializers.CharField(source="owner.nickname", read_only=True)
    owner_profile_image = serializers.ImageField(source="owner.profile_image", read_only=True)
    is_mine = serializers.SerializerMethodField()

    class Meta:
        model = VoiceProfile
        fields = ["id", "owner_nickname", "owner_profile_image", "is_mine", "status"]

    def get_is_mine(self, obj) -> bool:
        request = self.context.get("request")
        return request is not None and obj.owner_id == request.user.id


class TrainResponseSerializer(serializers.Serializer):
    profile_id = serializers.UUIDField()
    status = serializers.CharField()


class TTSRequestSerializer(serializers.Serializer):
    voice_profile_id = serializers.UUIDField()
    text = serializers.CharField(max_length=5000)
    content_id = serializers.UUIDField(required=False, allow_null=True)


class VoiceAssetSerializer(serializers.ModelSerializer):
    voice_url = serializers.SerializerMethodField()

    class Meta:
        model = VoiceAsset
        fields = ["id", "voice_url", "duration_ms", "created_at"]

    def get_voice_url(self, obj) -> str:
        request = self.context.get("request")
        file_name = os.path.basename(obj.file_path)
        url = f"/media/voice_assets/{file_name}"
        if request:
            return request.build_absolute_uri(url)
        return url


class GrantPermissionSerializer(serializers.Serializer):
    user_id = serializers.UUIDField()