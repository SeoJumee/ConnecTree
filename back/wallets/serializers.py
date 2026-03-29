from rest_framework import serializers
from web3 import Web3


class WalletTransferRequestSerializer(serializers.Serializer):
    user_op_data = serializers.JSONField()
    to_address = serializers.CharField(max_length=42)
    amount = serializers.IntegerField(min_value=1)

    def validate_to_address(self, value):
        if not Web3.is_address(value):
            raise serializers.ValidationError("유효한 이더리움 주소가 아닙니다.")
        return Web3.to_checksum_address(value)
