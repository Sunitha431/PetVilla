
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Seller
from .serializers import (
    SellerRegistrationSerializer,
    SellerLoginSerializer,
    SellerProfileSerializer
)

from orders.models import Order, OrderItem
from products.models import Product


class SellerRegistrationView(generics.CreateAPIView):
    queryset = Seller.objects.all()
    serializer_class = SellerRegistrationSerializer
    permission_classes = [AllowAny]


class SellerLoginView(TokenObtainPairView):
    serializer_class = SellerLoginSerializer


class SellerDashboardView(generics.RetrieveUpdateAPIView):
    serializer_class = SellerProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user.seller_profile


# Seller Orders
class SellerOrdersView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if not hasattr(request.user, 'seller_profile'):
            return Response(
                {'error': 'Only sellers can view seller orders.'},
                status=status.HTTP_403_FORBIDDEN
            )

        seller_items = OrderItem.objects.filter(
            product__seller=request.user
        ).select_related(
            'order',
            'order__user',
            'product'
        ).order_by('-order__created_at')

        result = []

        for item in seller_items:
            order = item.order

            result.append({
                'order_item_id': item.id,
                'order_id': order.id,
                'customer_name': order.full_name,
                'phone': order.phone,
                'address': order.address,
                'city': order.city,
                'state': order.state,
                'pincode': order.pincode,
                'product_name': item.product.title,
                'product_brand': item.product.brand,
                'quantity': item.quantity,
                'price': item.price,
                'amount': item.price * item.quantity,
                'status': item.status,
                'created_at': order.created_at,
            })

        return Response(result)


# Update Individual Order Item Status
class SellerUpdateOrderStatusView(APIView):

    permission_classes = [IsAuthenticated]

    def patch(self, request, order_item_id):

        if not hasattr(request.user, 'seller_profile'):
            return Response(
                {'error': 'Only sellers can update order status.'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            item = OrderItem.objects.select_related(
                'order'
            ).get(
                id=order_item_id,
                product__seller=request.user
            )

        except OrderItem.DoesNotExist:
            return Response(
                {'error': 'Order item not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        new_status = request.data.get('status')

        allowed_statuses = ['Shipped', 'Delivered']

        if new_status not in allowed_statuses:
            return Response(
                {'error': 'Status must be Shipped or Delivered.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if item.status in ['Delivered', 'Cancelled']:
            return Response(
                {'error': 'This order item cannot be updated.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if item.status == 'Pending' and new_status == 'Delivered':
            return Response(
                {'error': 'Please mark the item as Shipped first.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        item.status = new_status
        item.save(update_fields=['status'])

        # Update overall customer order status
        order = item.order
        all_items = order.items.all()

        if all_items.filter(status='Cancelled').count() == all_items.count():
            order.status = 'Cancelled'

        elif all_items.filter(status='Delivered').count() == all_items.count():
            order.status = 'Delivered'

        elif all_items.filter(status__in=['Shipped', 'Delivered']).exists():
            order.status = 'Shipped'

        else:
            order.status = 'Pending'

        order.save(update_fields=['status'])

        return Response({
            'message': 'Order item status updated successfully!',
            'order_item_id': item.id,
            'order_id': order.id,
            'item_status': item.status,
            'order_status': order.status
        })


# Seller Dashboard Statistics
class SellerDashboardStatsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if not hasattr(request.user, 'seller_profile'):
            return Response(
                {'error': 'Only sellers can view dashboard statistics.'},
                status=status.HTTP_403_FORBIDDEN
            )

        seller_items = OrderItem.objects.filter(
            product__seller=request.user
        )

        total_products = Product.objects.filter(
            seller=request.user
        ).count()

        total_orders = seller_items.values(
            'order_id'
        ).distinct().count()

        pending_orders = seller_items.filter(
            status='Pending'
        ).values('order_id').distinct().count()

        shipped_orders = seller_items.filter(
            status='Shipped'
        ).values('order_id').distinct().count()

        return Response({
            'total_products': total_products,
            'total_orders': total_orders,
            'pending_orders': pending_orders,
            'shipped_orders': shipped_orders,
        })
