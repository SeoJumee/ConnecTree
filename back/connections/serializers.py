from rest_framework import serializers

from .models import Connection, ConnectionMember, ConnectionRole


# ── 중첩 시리얼라이저 ──────────────────────────────────────────────────────────

class MemberSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source="user.id")
    nickname = serializers.CharField(source="user.nickname")
    profile_image = serializers.ImageField(source="user.profile_image", read_only=True)
    tree_type = serializers.IntegerField(source="user.tree_type", read_only=True)
    tree_color = serializers.IntegerField(source="user.tree_color", read_only=True)


    class Meta:
        model = ConnectionMember
        fields = ["user_id", "nickname", "profile_image", "tree_type", "tree_color", "role", "joined_at"]


# ── 목록 조회 ────────────────────────────────────────────────────────────────

class ConnectionListSerializer(serializers.ModelSerializer):
    """GET /api/v1/connections — 내가 속한 모임 목록."""
    name = serializers.CharField()
    role = serializers.SerializerMethodField()
    member_count = serializers.IntegerField()  # annotate 값

    class Meta:
        model = Connection
        fields = ["id", "name", "role", "member_count", "created_at"]

    def get_role(self, obj):
        request = self.context.get("request")
        if not request:
            return None
        member = obj.connectionmember_set.filter(user=request.user).first()
        return member.role if member else None


# ── 상세 조회 ────────────────────────────────────────────────────────────────

class ConnectionDetailSerializer(serializers.ModelSerializer):
    """GET /api/v1/connections/{id} — 모임 상세."""
    members = MemberSerializer(source="connectionmember_set", many=True)
    vault_count = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()

    class Meta:
        model = Connection
        fields = ["id", "name", "role", "members", "vault_count", "created_at"]

    def get_vault_count(self, obj):
        return obj.vaults.count()

    def get_role(self, obj):
        request = self.context.get("request")
        if not request:
            return None
        member = obj.connectionmember_set.filter(user=request.user).first()
        return member.role if member else None


# ── 생성 ────────────────────────────────────────────────────────────────────

class InitialMemberSerializer(serializers.Serializer):
    user_id = serializers.UUIDField()
    role = serializers.ChoiceField(
        choices=[ConnectionRole.MEMBER, ConnectionRole.OBSERVER],
        default=ConnectionRole.MEMBER,
    )


class ConnectionCreateSerializer(serializers.Serializer):
    """POST /api/v1/connections."""
    name = serializers.CharField(min_length=1, max_length=30)
    members = InitialMemberSerializer(many=True, required=False, default=list)


# ── 수정 ────────────────────────────────────────────────────────────────────

class ConnectionUpdateSerializer(serializers.Serializer):
    """PATCH /api/v1/connections/{id}."""
    name = serializers.CharField(min_length=1, max_length=30)


# ── 멤버 초대 ────────────────────────────────────────────────────────────────

class MemberInviteItemSerializer(serializers.Serializer):
    user_id = serializers.UUIDField()
    role = serializers.ChoiceField(
        choices=[ConnectionRole.MEMBER, ConnectionRole.OBSERVER],
        default=ConnectionRole.MEMBER,
    )


class MemberInviteSerializer(serializers.Serializer):
    """POST /api/v1/connections/{id}/members."""
    members = MemberInviteItemSerializer(many=True, min_length=1)


# ── 역할 변경 ────────────────────────────────────────────────────────────────

class MemberRoleUpdateSerializer(serializers.Serializer):
    """PATCH /api/v1/connections/{id}/members/{user_id}/role."""
    role = serializers.ChoiceField(choices=ConnectionRole.choices)
