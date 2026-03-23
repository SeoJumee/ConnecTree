from rest_framework import serializers

from .models import Wallet, WalletMember


class WalletMemberSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source='user.id')
    nickname = serializers.CharField(source='user.nickname')

    class Meta:
        model = WalletMember
        fields = ['user_id', 'nickname', 'signer_address', 'role']


class WalletSerializer(serializers.ModelSerializer):
    members = WalletMemberSerializer(source='walletmember_set', many=True)

    class Meta:
        model = Wallet
        fields = ['id', 'wallet_address', 'type', 'is_deployed', 'members', 'created_at']


class WalletCreateSerializer(serializers.Serializer):
    password = serializers.CharField(write_only=True, min_length=8)
