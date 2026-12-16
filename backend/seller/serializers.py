
from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Seller

from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework.exceptions import AuthenticationFailed


class SellerRegistrationSerializer(serializers.ModelSerializer):
    username = serializers.CharField(write_only=True)
    email = serializers.EmailField(write_only=True)
    password = serializers.CharField(write_only=True)

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                'A user with this username already exists.'
            )
        return value

    class Meta:
        model = Seller
        fields = [
            'username',
            'email',
            'password',
            'shop_name',
            'phone',
            'address',
        ]

    def create(self, validated_data):
        username = validated_data.pop('username')
        email = validated_data.pop('email')
        password = validated_data.pop('password')

        user = User.objects.create_user(
            username=username,
            email=email,
            password=password
        )

        seller = Seller.objects.create(
            user=user,
            **validated_data
        )

        return seller


class SellerLoginSerializer(TokenObtainPairSerializer):

    def validate(self, attrs):
        data = super().validate(attrs)

        if not hasattr(self.user, 'seller_profile'):
            raise AuthenticationFailed(
                'This account is not registered as a seller.'
            )

        return data
class SellerProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = Seller
        fields = [
            'username',
            'email',
            'shop_name',
            'phone',
            'address',
            'created_at',
        ]
        read_only_fields = ['username', 'email', 'created_at']