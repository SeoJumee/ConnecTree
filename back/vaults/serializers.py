from rest_framework import serializers
from django.utils import timezone
from .models import Vault, VaultMember, AssetTransaction, TransactionApproval, VaultStatus
from decimal import Decimal

class VaultMemberSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    nickname = serializers.CharField(source='user.nickname', read_only=True)

    class Meta:
        model = VaultMember
        fields = ['id', 'user', 'username', 'nickname', 'role', 'joined_at']

class VaultSerializer(serializers.ModelSerializer):
    # 프론트엔드 AccountData 인터페이스 대응
    groupName = serializers.CharField(source='connection.name', read_only=True)
    title = serializers.CharField(source='vault_name', read_only=True)
    balance = serializers.SerializerMethodField()
    goalAmount = serializers.FloatField(source='target_amount', read_only=True)
    targetDate = serializers.DateTimeField(source='target_date', read_only=True, format="%Y-%m-%d")
    startDate = serializers.SerializerMethodField()
    status = serializers.CharField(source='vault_status', read_only=True)
    participantCount = serializers.IntegerField(source='total_signers', read_only=True)
    progressRate = serializers.SerializerMethodField()
    vaultType = serializers.SerializerMethodField()

    class Meta:
        model = Vault
        fields = [
            'id', 'groupName', 'title', 'balance', 'goalAmount', 'targetDate', 
            'startDate', 'status', 'progressRate', 'participantCount', 'vaultType',
            'threshold', 'vault_address'
        ]

    def get_balance(self, obj):
        return float(obj.asset.balance) if obj.asset else 0.0

    def get_startDate(self, obj):
        # asset 생성일을 우선하되 없으면 금고 생성일 사용 (예외 방지)
        date = obj.asset.created_at if obj.asset else None
        if not date:
            # Vault 모델에 created_at이 없을 수도 있으므로 확인 (없으면 현재 시간)
            date = getattr(obj, 'created_at', timezone.now())
        return date.strftime("%Y-%m-%d")

    def get_vaultType(self, obj):
        if obj.target_amount and obj.target_amount > 0:
            return "목표 금액형"
        elif obj.target_date:
            return "기간형"
        return "자유형"

    def get_progress_rate(self, obj):
        # 1. 목표 금액형 진행률 계산
        if obj.target_amount and obj.target_amount > 0:
            balance = obj.asset.balance if obj.asset else 0
            rate = (float(balance) / float(obj.target_amount)) * 100
            return min(round(rate, 2), 100.0)
        
        # 2. 기간형 진행률 계산
        elif obj.target_date:
            start_date = obj.asset.created_at if obj.asset else timezone.now()
            end_date = obj.target_date
            now = timezone.now()
            
            total_duration = (end_date - start_date).total_seconds()
            if total_duration <= 0: return 100.0
            
            elapsed_duration = (now - start_date).total_seconds()
            rate = (elapsed_duration / total_duration) * 100
            return max(0.0, min(round(rate, 2), 100.0))
        
        # 3. 자유형
        return 0.0

class VaultCreateInputSerializer(serializers.Serializer):
    connection_id = serializers.UUIDField()
    vault_name = serializers.CharField(max_length=255)
    member_ids = serializers.ListField(child=serializers.UUIDField())
    threshold = serializers.IntegerField(min_value=1)
    target_date = serializers.DateTimeField(required=False, allow_null=True)
    target_amount = serializers.DecimalField(max_digits=30, decimal_places=18, required=False, allow_null=True)

    def validate(self, data):
        target_date = data.get('target_date')
        target_amount = data.get('target_amount')

        if target_date and target_amount:
            raise serializers.ValidationError(
                "목표 금액(target_amount)과 목표 날짜(target_date)를 동시에 설정할 수 없습니다."
            )
        
        member_ids = data.get('member_ids', [])
        if data.get('threshold') > len(member_ids):
            raise serializers.ValidationError("정족수는 멤버 수보다 클 수 없습니다.")

        return data

class AssetTransactionSerializer(serializers.ModelSerializer):
    approvals = serializers.SerializerMethodField()
    proposer = serializers.CharField(source='vaultdetail.proposer.username', read_only=True)

    class Meta:
        model = AssetTransaction
        fields = [
            'id', 'to_address', 'amount', 'nonce', 'type', 'status', 
            'tx_hash', 'description', 'created_at', 'proposer', 'approvals'
        ]
    
    def get_approvals(self, obj):
        return TransactionApprovalSerializer(obj.approvals.all(), many=True).data

class TransactionApprovalSerializer(serializers.ModelSerializer):
    member_username = serializers.CharField(source='member.user.username', read_only=True)

    class Meta:
        model = TransactionApproval
        fields = ['id', 'member', 'member_username', 'signature', 'is_approved', 'comment', 'created_at']

class TransactionProposeInputSerializer(serializers.Serializer):
    account_id = serializers.UUIDField()
    to_address = serializers.CharField(max_length=255)
    amount = serializers.DecimalField(max_digits=30, decimal_places=0)
    description = serializers.CharField(max_length=255, required=False, allow_blank=True)
    signature = serializers.CharField()
