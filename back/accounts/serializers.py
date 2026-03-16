from rest_framework import serializers
from .models import User, Friendship


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'nickname', 'profile_image', 'date_joined']
        read_only_fields = ['id', 'email', 'date_joined']


class UserUpdateSerializer(serializers.Serializer):
    nickname = serializers.CharField(max_length=255, required=False)
    profile_image = serializers.ImageField(required=False, allow_null=True)


class UserSearchSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'nickname', 'profile_image']


class FriendshipSerializer(serializers.ModelSerializer):
    from_user = UserSearchSerializer()
    to_user = UserSearchSerializer()

    class Meta:
        model = Friendship
        fields = ['id', 'from_user', 'to_user', 'status', 'created_at']
