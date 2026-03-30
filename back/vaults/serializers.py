from decimal import Decimal

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import serializers

from connections.models import Connection, ConnectionMember
from .models import AssetTransaction, TransactionApproval, Vault, VaultMember


User = get_user_model()


class VaultMemberSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    nickname = serializers.CharField(source="user.nickname", read_only=True)

    class Meta:
        model = VaultMember
        fields = ["id", "user", "username", "nickname", "role", "joined_at"]


class VaultSerializer(serializers.ModelSerializer):
    groupName = serializers.CharField(source="connection.name", read_only=True)
    title = serializers.CharField(source="vault_name", read_only=True)
    balance = serializers.SerializerMethodField()
    goalAmount = serializers.FloatField(source="target_amount", read_only=True)
    targetDate = serializers.DateTimeField(
        source="target_date",
        read_only=True,
        format="%Y-%m-%d",
    )
    startDate = serializers.SerializerMethodField()
    status = serializers.CharField(source="vault_status", read_only=True)
    members = VaultMemberSerializer(many=True, read_only=True)
    participantCount = serializers.IntegerField(source="total_signers", read_only=True)
    progressRate = serializers.SerializerMethodField()
    vaultType = serializers.SerializerMethodField()

    class Meta:
        model = Vault
        fields = [
            "id",
            "groupName",
            "title",
            "balance",
            "goalAmount",
            "targetDate",
            "startDate",
            "status",
            "members",
            "progressRate",
            "participantCount",
            "vaultType",
            "threshold",
            "vault_address",
        ]

    def get_balance(self, obj):
        return float(obj.asset.balance) if obj.asset else 0.0

    def get_startDate(self, obj):
        date = obj.asset.created_at if obj.asset else None
        if not date:
            date = getattr(obj, "created_at", timezone.now())
        return date.strftime("%Y-%m-%d")

    def get_vaultType(self, obj):
        if obj.target_amount and obj.target_amount > 0:
            return "목표 금액형"
        if obj.target_date:
            return "기간형"
        return "자유형"

    def get_progressRate(self, obj):
        if obj.target_amount and obj.target_amount > 0:
            balance = obj.asset.balance if obj.asset else Decimal("0")
            rate = (float(balance) / float(obj.target_amount)) * 100
            return min(round(rate, 2), 100.0)

        if obj.target_date:
            start_date = obj.asset.created_at.date() if obj.asset else timezone.now().date()
            end_date = obj.target_date.date() if hasattr(obj.target_date, "date") else obj.target_date
            now = timezone.now().date()
            total_days = (end_date - start_date).days

            if total_days <= 0:
                return 100.0

            elapsed_days = (now - start_date).days
            rate = (elapsed_days / total_days) * 100
            return max(0.0, min(round(rate, 2), 100.0))

        return 0.0


class VaultCreateInputSerializer(serializers.Serializer):
    connection_id = serializers.UUIDField()
    vault_name = serializers.CharField(max_length=255)
    member_ids = serializers.ListField(child=serializers.UUIDField())
    threshold = serializers.IntegerField(min_value=1)
    target_date = serializers.DateTimeField(required=False, allow_null=True)
    target_amount = serializers.DecimalField(
        max_digits=30,
        decimal_places=18,
        required=False,
        allow_null=True,
    )

    def validate(self, data):
        target_date = data.get("target_date")
        target_amount = data.get("target_amount")

        if target_date and target_amount:
            raise serializers.ValidationError(
                "목표 금액(target_amount)과 목표 날짜(target_date)를 동시에 설정할 수 없습니다."
            )

        if target_date and target_date.date() < timezone.now().date():
            raise serializers.ValidationError(
                "목표 날짜(target_date)는 과거 날짜로 설정할 수 없습니다."
            )

        if target_amount is not None and target_amount < 0:
            raise serializers.ValidationError(
                "목표 금액은 음수로 설정할 수 없습니다."
            )

        request = self.context.get("request")
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            raise serializers.ValidationError("인증된 사용자 정보가 필요합니다.")

        connection = Connection.objects.filter(id=data["connection_id"]).first()
        if not connection:
            raise serializers.ValidationError(
                {"connection_id": "존재하지 않는 모임입니다."}
            )

        if not ConnectionMember.objects.filter(connection=connection, user=user).exists():
            raise serializers.ValidationError(
                {"connection_id": "해당 모임의 멤버만 금고를 생성할 수 있습니다."}
            )

        requested_member_ids = []
        for member_id in data.get("member_ids", []):
            if str(member_id) not in {str(existing_id) for existing_id in requested_member_ids}:
                requested_member_ids.append(member_id)

        final_member_ids = [user.id]
        for member_id in requested_member_ids:
            if str(member_id) != str(user.id):
                final_member_ids.append(member_id)

        connection_member_ids = {
            str(member_id)
            for member_id in ConnectionMember.objects.filter(
                connection=connection,
                user_id__in=final_member_ids,
            ).values_list("user_id", flat=True)
        }
        missing_connection_member_ids = {str(member_id) for member_id in final_member_ids} - connection_member_ids
        if missing_connection_member_ids:
            raise serializers.ValidationError(
                {"member_ids": "모든 금고 멤버는 같은 모임의 멤버여야 합니다."}
            )

        member_users_by_id = User.objects.in_bulk(final_member_ids)
        if len(member_users_by_id) != len(final_member_ids):
            raise serializers.ValidationError(
                {"member_ids": "존재하지 않는 사용자가 포함되어 있습니다."}
            )

        member_users = [member_users_by_id[member_id] for member_id in final_member_ids]
        if data["threshold"] > len(member_users):
            raise serializers.ValidationError(
                {"threshold": "threshold는 최종 멤버 수를 초과할 수 없습니다."}
            )

        data["connection"] = connection
        data["member_users"] = member_users
        return data


class AssetTransactionSerializer(serializers.ModelSerializer):
    approvals = serializers.SerializerMethodField()
    proposer = serializers.SerializerMethodField()

    class Meta:
        model = AssetTransaction
        fields = [
            "id",
            "to_address",
            "amount",
            "nonce",
            "type",
            "status",
            "tx_hash",
            "description",
            "created_at",
            "proposer",
            "approvals",
        ]

    def get_approvals(self, obj):
        return TransactionApprovalSerializer(obj.approvals.all(), many=True).data

    def get_proposer(self, obj):
        vault_detail = obj.vaultdetail_set.select_related("proposer").first()
        if not vault_detail or not vault_detail.proposer:
            return None
        return vault_detail.proposer.username


class TransactionApprovalSerializer(serializers.ModelSerializer):
    member_username = serializers.CharField(source="member.user.username", read_only=True)

    class Meta:
        model = TransactionApproval
        fields = [
            "id",
            "member",
            "member_username",
            "signature",
            "is_approved",
            "comment",
            "created_at",
        ]


class TransactionProposeInputSerializer(serializers.Serializer):
    account_id = serializers.UUIDField()
    to_address = serializers.CharField(max_length=255)
    amount = serializers.DecimalField(max_digits=30, decimal_places=0)
    description = serializers.CharField(max_length=255, required=False, allow_blank=True)
    signature = serializers.CharField()
