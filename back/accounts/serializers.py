import re

from dj_rest_auth.registration.serializers import RegisterSerializer
from rest_framework import serializers
from vaults.models import AssetAccount, AssetTransaction
from wallets.services import create_wallet
from django.db import transaction

from .models import User


_RESERVED_USERNAMES = {
    'admin', 'administrator', 'root', 'superuser', 'null', 'undefined',
    'system', 'test', 'guest', 'anonymous', 'support', 'sys', '0x00',
    'owner', 'manager', 'master', 'user', 'users', 'public', 'nobody',
    'support', 'help', 'info', 'contact', 'webmaster', 'security', 
    'select', 'from', 'where', 'insert', 'update', 'delete', 'drop', 
    'table', 'database', 'create', 'alter', 'grant', 'true', 'false',
}


class CustomRegisterSerializer(RegisterSerializer):
    """
    회원가입 시리얼라이저.
    - username : 영어 소문자 + 숫자, 4~12자, 숫자로 시작 불가, 예약어 금지, 중복 금지
    - password : 영문 + 숫자 + 특수문자 조합, 8~30자, 공백 불허, 아이디 포함 금지
    - nickname : 한글/영문/숫자, 2~20자
    """
    nickname = serializers.CharField(min_length=2, max_length=20)

    def validate_email(self, value: str) -> str:
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("이미 가입된 이메일입니다.")
        return value

    def validate_password1(self, value: str) -> str:
        if ' ' in value:
            raise serializers.ValidationError("비밀번호에 공백을 포함할 수 없습니다.")
        if not (8 <= len(value) <= 30):
            raise serializers.ValidationError("비밀번호는 8~30자여야 합니다.")
        if not re.search(r'[A-Za-z]', value):
            raise serializers.ValidationError("비밀번호에 영문자를 포함해야 합니다.")
        if not re.search(r'[0-9]', value):
            raise serializers.ValidationError("비밀번호에 숫자를 포함해야 합니다.")
        if not re.search(r'[!@#$%^&*()]', value):
            raise serializers.ValidationError("비밀번호에 특수문자(!@#$%^&*())를 포함해야 합니다.")
        return value

    def validate_nickname(self, value: str) -> str:
        if not re.fullmatch(r'[가-힣a-zA-Z0-9]{2,20}', value):
            raise serializers.ValidationError(
                "닉네임은 한글·영문·숫자만 포함, 2~20자여야 합니다."
            )
        return value

    def validate(self, data: dict) -> dict:
        data = super().validate(data)
        username = data.get('username', '')
        password = data.get('password1', '')
        if username and username.lower() in password.lower():
            raise serializers.ValidationError(
                {"password1": "비밀번호에 아이디를 포함할 수 없습니다."}
            )
        return data
    
    @transaction.atomic
    def save(self, request):
        user = super().save(request)
        user.nickname = self.validated_data.get('nickname', '')
        # allauth 65+는 save_user()에서 password1 키를 인식 못해 비밀번호 미저장 → 직접 설정
        password = self.validated_data.get('password1')
        if password and not user.has_usable_password():
            user.set_password(password)
        user.save(update_fields=['nickname', 'password'])
        return user
    
    def custom_signup(self, request, user):
        super().custom_signup(request, user)
        
        raw_password = self.validated_data.get('password1')
        
        create_wallet(user, raw_password)


class CheckUsernameInputSerializer(serializers.Serializer):
    username = serializers.CharField()

    def validate_username(self, value: str) -> str:
        """아이디 정규식, 예약어, 중복 검사를 수행하는 공통 함수"""
        if not re.fullmatch(r'[a-z][a-z0-9]{3,11}', value):
            raise serializers.ValidationError(
                "아이디는 영어 소문자로 시작하고 소문자·숫자만 포함, 4~12자여야 합니다."
            )
        if value in _RESERVED_USERNAMES:
            raise serializers.ValidationError("사용할 수 없는 아이디입니다.")
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("이미 사용 중인 아이디입니다.")
        return value


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'nickname', 'profile_image', 'tree_type', 'tree_color', 'date_joined']
        read_only_fields = ['id', 'username', 'email', 'date_joined']


class UserUpdateSerializer(serializers.Serializer):
    nickname = serializers.CharField(min_length=2, max_length=20, required=False)
    profile_image = serializers.ImageField(required=False, allow_null=True)
    tree_type = serializers.IntegerField(min_value=1, max_value=3, required=False)
    tree_color = serializers.ChoiceField(
        choices=['green', 'blue', 'red', 'yellow', 'purple', 'orange', 'navy', 'pink'],
        required=False,
    )

    def validate_nickname(self, value: str) -> str:
        if not re.fullmatch(r'[가-힣a-zA-Z0-9]{2,20}', value):
            raise serializers.ValidationError(
                "닉네임은 한글·영문·숫자만 포함, 2~20자여야 합니다."
            )
        return value


class UserSearchSerializer(serializers.ModelSerializer):
    shared_connections = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'nickname', 'profile_image', 'shared_connections']

    def get_shared_connections(self, obj):
        requesting_user = self.context.get('requesting_user')
        if not requesting_user:
            return []
        from . import selectors
        return selectors.get_shared_connections(user1=requesting_user, user2=obj)


class PersonalWalletTransactionSerializer(serializers.ModelSerializer):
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
        ]


class PersonalWalletSerializer(serializers.ModelSerializer):
    wallet_address = serializers.CharField(source="wallet.wallet_address", read_only=True)
    wallet_type = serializers.CharField(source="wallet.type", read_only=True)
    is_deployed = serializers.BooleanField(source="wallet.is_deployed", read_only=True)
    network_name = serializers.CharField(source="network.name", read_only=True)
    network_symbol = serializers.CharField(source="network.native_symbol", read_only=True)

    class Meta:
        model = AssetAccount
        fields = [
            "id",
            "wallet_address",
            "wallet_type",
            "is_deployed",
            "balance",
            "network_name",
            "network_symbol",
            "updated_at",
        ]
