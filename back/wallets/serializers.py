from rest_framework import serializers

class RegisterSessionKeySerializer(serializers.Serializer):
    # write_only=True: 응답 시 비밀번호가 절대 노출되지 않도록 강력히 차단합니다.
    password = serializers.CharField(write_only=True, required=True)
    session_key_address = serializers.CharField(max_length=42, required=True)
    
    # 세션 키 유지 시간 (선택 사항, 기본값 1시간)
    duration_hours = serializers.IntegerField(default=1, min_value=1, max_value=24)

    def validate_session_key_address(self, value):
        from web3 import Web3
        if not Web3.is_address(value):
            raise serializers.ValidationError("유효한 이더리움 지갑 주소가 아닙니다.")
        return Web3.to_checksum_address(value)
