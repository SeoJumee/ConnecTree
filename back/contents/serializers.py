import re

from django.utils import timezone
from rest_framework import serializers

from .models import (
    Content, ContentMediaMapping, ContentPermission, ContentReadLog,
    ContentRole, ContentType, ContentVisibility,
)


def _strip_html(text: str) -> str:
    """HTML 태그 제거 (XSS 방지)"""
    return re.sub(r'<[^>]+>', '', text).strip()


# ── 공통 중첩 시리얼라이저 ────────────────────────────────────────────────────

class AuthorSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    nickname = serializers.CharField()


class ContentMediaSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(source="media.id")
    file_url = serializers.CharField(source="media.file_url")

    class Meta:
        model = ContentMediaMapping
        fields = ["id", "file_url", "sort_order"]


class ContentPermissionSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source="user.id")
    nickname = serializers.CharField(source="user.nickname")

    class Meta:
        model = ContentPermission
        fields = ["user_id", "nickname", "role"]


# ── 목록 조회 ────────────────────────────────────────────────────────────────

class ContentListSerializer(serializers.ModelSerializer):
    author = AuthorSerializer()
    connection_name = serializers.SerializerMethodField()
    is_favorited = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    has_tts = serializers.SerializerMethodField()

    class Meta:
        model = Content
        fields = [
            "id", "type", "title", "author",
            "visibility", "status", "connection_name",
            "is_favorited", "thumbnail_url", "has_tts", "created_at",
        ]

    def get_connection_name(self, obj):
        return obj.connection.name if obj.connection else None

    def get_is_favorited(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return ContentReadLog.objects.filter(
            content=obj, user=request.user, is_favorited=True
        ).exists()

    def get_thumbnail_url(self, obj):
        first = obj.contentmediamapping_set.order_by("sort_order").first()
        return first.media.file_url if first else None

    def get_has_tts(self, obj):
        from voices.models import VoiceProfile
        return VoiceProfile.objects.filter(owner=obj.author, status=VoiceProfile.Status.READY).exists()


# ── 상세 조회 ────────────────────────────────────────────────────────────────

class ContentDetailSerializer(serializers.ModelSerializer):
    author = AuthorSerializer()
    media = ContentMediaSerializer(source="contentmediamapping_set", many=True)
    permissions = ContentPermissionSerializer(source="contentpermission_set", many=True)
    connection_name = serializers.SerializerMethodField()
    has_tts = serializers.SerializerMethodField()
    is_favorited = serializers.SerializerMethodField()

    class Meta:
        model = Content
        fields = [
            "id", "type", "title", "body_md", "cid", "status",
            "visibility", "merkle_root", "onchain_sync_status", "open_at",
            "author", "connection_name", "media", "permissions",
            "voice_url", "has_tts", "is_favorited", "created_at",
        ]

    def get_connection_name(self, obj):
        return obj.connection.name if obj.connection else None

    def get_has_tts(self, obj):
        from voices.models import VoiceProfile
        return VoiceProfile.objects.filter(owner=obj.author, status=VoiceProfile.Status.READY).exists()

    def get_is_favorited(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return ContentReadLog.objects.filter(
            content=obj, user=request.user, is_favorited=True
        ).exists()

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if (
            instance.type == ContentType.CAPSULE
            and instance.open_at
            and instance.open_at > timezone.now()
        ):
            data["body_md"] = None
            data["media"] = []
            data["voice_url"] = None
            data["has_tts"] = False
        return data


# ── 공개 예정 캡슐 ────────────────────────────────────────────────────────────

class UpcomingCapsuleSerializer(serializers.ModelSerializer):
    author = AuthorSerializer()

    class Meta:
        model = Content
        fields = ["id", "title", "open_at", "author"]


# ── 입력 시리얼라이저 ─────────────────────────────────────────────────────────

class PermissionInputSerializer(serializers.Serializer):
    user_id = serializers.UUIDField()
    role = serializers.ChoiceField(choices=ContentRole.choices, required=False, default=ContentRole.VIEWER)
    action = serializers.ChoiceField(choices=["add", "remove"], default="add")


class ContentCreateSerializer(serializers.Serializer):
    type = serializers.ChoiceField(choices=ContentType.choices)
    title = serializers.CharField(max_length=100, min_length=1)
    body_md = serializers.CharField(required=False, default="", allow_blank=True)
    visibility = serializers.ChoiceField(choices=ContentVisibility.choices, default=ContentVisibility.PUBLIC)
    connection_id = serializers.UUIDField(required=False, allow_null=True, default=None)
    open_at = serializers.DateTimeField(required=False, allow_null=True, default=None)
    receiver_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
    permissions = PermissionInputSerializer(many=True, required=False, default=list)
    wallet_address = serializers.CharField(required=False, allow_null=True, default=None)
    wallet_signature = serializers.CharField(required=False, allow_null=True, default=None)
    sign_message = serializers.CharField(required=False, allow_null=True, default=None)

    def validate_title(self, value):
        value = _strip_html(value.strip())
        if not value:
            raise serializers.ValidationError("제목은 공백만으로 구성될 수 없습니다.")
        return value

    def validate(self, attrs):
        if attrs.get("type") == ContentType.MESSAGE and not attrs.get("receiver_ids"):
            raise serializers.ValidationError({"receiver_ids": "MESSAGE 타입은 수신자(receiver_ids)가 필수입니다."})
        if attrs.get("type") == ContentType.CAPSULE and not attrs.get("open_at"):
            raise serializers.ValidationError({"open_at": "CAPSULE 타입은 open_at이 필수입니다."})
        if attrs.get("visibility") == ContentVisibility.RELATIONSHIP and not attrs.get("connection_id"):
            raise serializers.ValidationError({"connection_id": "RELATIONSHIP 공개는 connection_id가 필수입니다."})
        wallet_fields = [attrs.get("wallet_address"), attrs.get("wallet_signature"), attrs.get("sign_message")]
        if any(wallet_fields) and not all(wallet_fields):
            raise serializers.ValidationError("wallet_address, wallet_signature, sign_message는 모두 함께 전달해야 합니다.")
        return attrs


class ContentUpdateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=100, min_length=1, required=False)
    body_md = serializers.CharField(required=False, allow_blank=True)
    visibility = serializers.ChoiceField(choices=ContentVisibility.choices, required=False)
    open_at = serializers.DateTimeField(required=False, allow_null=True)

    def validate_title(self, value):
        value = _strip_html(value.strip())
        if not value:
            raise serializers.ValidationError("제목은 공백만으로 구성될 수 없습니다.")
        return value


class PermissionsWriteSerializer(serializers.Serializer):
    permissions = PermissionInputSerializer(many=True)


# ── 미디어 응답 ───────────────────────────────────────────────────────────────

class MediaUploadResultSerializer(serializers.Serializer):
    media_id = serializers.UUIDField()
    file_url = serializers.CharField()
    file_hash = serializers.CharField()
    sort_order = serializers.IntegerField()


# ── TTS 요청/응답 ─────────────────────────────────────────────────────────────

class ContentTTSRequestSerializer(serializers.Serializer):
    voice_profile_id = serializers.UUIDField()


# ── NFT 응답 ──────────────────────────────────────────────────────────────────

class ValueTokenSerializer(serializers.Serializer):
    value_token_id = serializers.UUIDField(source="id")
    nft_token_id = serializers.CharField(allow_blank=True, allow_null=True)
    contract_address = serializers.CharField(allow_blank=True, allow_null=True)
    status = serializers.CharField()


# ── NFT 입출력 ─────────────────────────────────────────────────────────────────

class NFTGenerateSerializer(serializers.Serializer):
    vault_id = serializers.UUIDField()
    photo = serializers.ImageField()
    description = serializers.CharField(max_length=500, allow_blank=True, default="")


class NFTMintSerializer(serializers.Serializer):
    vault_id = serializers.UUIDField()
    title = serializers.CharField(max_length=100)
    image_url = serializers.CharField()
    description = serializers.CharField(max_length=500, allow_blank=True, default="")


class NFTGenerateResultSerializer(serializers.Serializer):
    ai_title = serializers.CharField()
    ai_image_url = serializers.CharField()
    ai_description = serializers.CharField()


class NFTMintResultSerializer(serializers.Serializer):
    content_id = serializers.UUIDField()
    value_token_id = serializers.UUIDField()
    nft_token_id = serializers.CharField(allow_blank=True)
    contract_address = serializers.CharField(allow_blank=True)
    cid = serializers.CharField(allow_blank=True)
    status = serializers.CharField()


    ai_summary = serializers.CharField(allow_blank=True, allow_null=True)
    status = serializers.CharField()
