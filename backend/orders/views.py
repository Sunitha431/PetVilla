
from decimal import Decimal

from django.db import transaction
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from cart.models import CartItem
from products.models import Product
from .models import Order, OrderItem
from .serializers import OrderSerializer


class OrderView(APIView):

    permission_classes = [IsAuthenticated]

    # Get My Orders
    def get(self, request):
        orders = Order.objects.filter(
            user=request.user
        ).order_by('-created_at')

        serializer = OrderSerializer(orders, many=True)
        return Response(serializer.data)

    # Place Order
    def post(self, request):
        data = request.data
        address = data.get('address')

        if not isinstance(address, dict):
            return Response(
                {'error': 'Please provide delivery address details.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        required_fields = [
            'full_name', 'phone', 'address',
            'city', 'state', 'pincode'
        ]

        for field in required_fields:
            if not str(address.get(field, '')).strip():
                return Response(
                    {'error': f'{field} is required.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

        payment_method = data.get('payment_method')
        if payment_method not in ['COD', 'CARD', 'PHONEPE', 'GPAY']:
            return Response(
                {'error': 'Invalid payment method.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        packaging = data.get('packaging')
        if packaging not in ['STANDARD', 'GIFT']:
            return Response(
                {'error': 'Invalid packaging option.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():
            cart_items = list(
                CartItem.objects.filter(
                    user=request.user
                ).select_related('product')
            )

            if not cart_items:
                return Response(
                    {'error': 'Your cart is empty.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            product_ids = [item.product_id for item in cart_items]

            locked_products = Product.objects.select_for_update().filter(
                id__in=product_ids
            ).order_by('id')

            product_map = {
                product.id: product
                for product in locked_products
            }

            for item in cart_items:
                product = product_map.get(item.product_id)

                if product is None:
                    return Response(
                        {'error': 'A product in your cart is no longer available.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if not product.availability:
                    return Response(
                        {'error': f'{product.title} is not available.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if product.stock_quantity < item.quantity:
                    return Response(
                        {
                            'error': (
                                f'Insufficient stock for {product.title}. '
                                f'Available stock: {product.stock_quantity}.'
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

            total_amount = sum(
                (
                    product_map[item.product_id].price * item.quantity
                    for item in cart_items
                ),
                Decimal('0.00')
            )

            order = Order.objects.create(
                user=request.user,
                total_amount=total_amount,
                full_name=address['full_name'].strip(),
                phone=address['phone'].strip(),
                address=address['address'].strip(),
                city=address['city'].strip(),
                state=address['state'].strip(),
                pincode=address['pincode'].strip(),
                payment_method=payment_method,
                packaging=packaging
            )

            for item in cart_items:
                product = product_map[item.product_id]

                OrderItem.objects.create(
                    order=order,
                    product=product,
                    product_title=product.title,
                    product_image=product.imageUrl,
                    brand=product.brand,
                    unit=product.unit,
                    quantity=item.quantity,
                    price=product.price
                )

                product.stock_quantity -= item.quantity
                product.save(update_fields=['stock_quantity'])

            CartItem.objects.filter(user=request.user).delete()

        serializer = OrderSerializer(order)

        return Response(
            {
                'message': 'Order placed successfully!',
                'order': serializer.data
            },
            status=status.HTTP_201_CREATED
        )


# Cancel Order and Restore Stock
class CancelOrderView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, order_id):

        with transaction.atomic():
            try:
                order = Order.objects.select_for_update().get(
                    id=order_id,
                    user=request.user
                )
            except Order.DoesNotExist:
                return Response(
                    {'error': 'Order not found.'},
                    status=status.HTTP_404_NOT_FOUND
                )

            if order.status in ['Shipped', 'Delivered', 'Cancelled']:
                return Response(
                    {'error': 'This order cannot be cancelled.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            order_items = list(
                order.items.select_related('product').all()
            )

            product_ids = [item.product_id for item in order_items]

            products = Product.objects.select_for_update().filter(
                id__in=product_ids
            )

            product_map = {product.id: product for product in products}

            for item in order_items:
                product = product_map.get(item.product_id)

                if product:
                    product.stock_quantity += item.quantity
                    product.save(update_fields=['stock_quantity'])

                item.status = 'Cancelled'
                item.save(update_fields=['status'])

            order.status = 'Cancelled'
            order.save(update_fields=['status'])

        return Response(
            {
                'message': 'Order cancelled and stock restored successfully!',
                'order_id': order.id,
                'status': order.status
            },
            status=status.HTTP_200_OK
        )
