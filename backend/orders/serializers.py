
from rest_framework import serializers
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):

    stock_quantity = serializers.IntegerField(
        source='product.stock_quantity',
        read_only=True
    )

    class Meta:
        model = OrderItem
        fields = [
            'id',
            'product',
            'product_title',
            'product_image',
            'brand',
            'unit',
            'quantity',
            'price',
            'status',
            'stock_quantity'
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            'id',
            'total_amount',
            'full_name',
            'phone',
            'address',
            'city',
            'state',
            'pincode',
            'payment_method',
            'packaging',
            'status',
            'created_at',
            'items'
        ]
