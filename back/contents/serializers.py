from django.utils import timezone
from rest_framework import serializers

from .models import Content, ContentMediaMapping, ContentPermission, ContentRole, ContentType


# ── 공통 중첩 시리얼라이저 ────────────────────────────────────────────────────

class AuthorSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    nickname = serializers.CharField()


class ContentMediaSerializer(serializers.ModelSerializer):
    """ContentMediaMapping → media 정보 + sort_order 노출."""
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

    class Meta:
        model = Content
        fields = ["id", "type", "title", "author", "status", "created_at"]


# ── 상세 조회 ────────────────────────────────────────────────────────────────

class ContentDetailSerializer(serializers.ModelSerializer):
    author = AuthorSerializer()
    media = ContentMediaSerializer(source="contentmediamapping_set", many=True)
    permissions = ContentPermissionSerializer(source="contentpermission_set", many=True)
    has_tts = serializers.SerializerMethodField()

    class Meta:
        model = Content
        fields = [
            "id", "type", "title", "body_md", "cid", "status",
            "merkle_root", "onchain_sync_status", "open_at",
            "author", "media", "permissions",
            "voice_url", "has_tts", "created_at",
        ]

    def get_has_tts(self, obj):
        return bool(obj.voice_url)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # CAPSULE이고 아직 open_at이 지나지 않았으면 본문/미디어 마스킹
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
    role = serializers.ChoiceField(choices=ContentRole.choices)


class ContentCreateSerializer(serializers.Serializer):
    type = serializers.ChoiceField(choices=ContentType.choices)
    title = serializers.CharField(max_length=100)
    body_md = serializers.CharField(required=False, default="", allow_blank=True)
    open_at = serializers.DateTimeField(required=False, allow_null=True, default=None)
    permissions = PermissionInputSerializer(many=True, required=False, default=list)
    # 게이트키퍼 필드 (선택) — 지갑 서명 검증용
    wallet_address = serializers.CharField(required=False, allow_null=True, default=None)
    wallet_signature = serializers.CharField(required=False, allow_null=True, default=None)
    sign_message = serializers.CharField(required=False, allow_null=True, default=None)

    def validate(self, attrs):
        if attrs.get("type") == ContentType.CAPSULE and not attrs.get("open_at"):
            raise serializers.ValidationError({"open_at": "CAPSULE 타입은 open_at이 필수입니다."})
        # wallet 필드는 셋 다 있거나 셋 다 없어야 함
        wallet_fields = [attrs.get("wallet_address"), attrs.get("wallet_signature"), attrs.get("sign_message")]
        if any(wallet_fields) and not all(wallet_fields):
            raise serializers.ValidationError("wallet_address, wallet_signature, sign_message는 모두 함께 전달해야 합니다.")
        return attrs


class ContentUpdateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=100, required=False)
    body_md = serializers.CharField(required=False, allow_blank=True)
    open_at = serializers.DateTimeField(required=False, allow_null=True)


class PermissionsWriteSerializer(serializers.Serializer):
    permissions = PermissionInputSerializer(many=True)


# ── 미디어 응답 ───────────────────────────────────────────────────────────────

class MediaUploadResultSerializer(serializers.Serializer):
    media_id = serializers.UUIDField()
    file_url = serializers.CharField()
    file_hash = serializers.CharField()
    sort_order = serializers.IntegerField()


# ── NFT 응답 ──────────────────────────────────────────────────────────────────

class ValueTokenSerializer(serializers.Serializer):
    value_token_id = serializers.UUIDField(source="id")
    nft_token_id = serializers.CharField(allow_blank=True)
    contract_address = serializers.CharField(allow_blank=True)
