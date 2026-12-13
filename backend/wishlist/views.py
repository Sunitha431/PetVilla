
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Wishlist
from .serializers import WishlistSerializer


class WishlistView(generics.ListAPIView):
    serializer_class = WishlistSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Wishlist.objects.filter(user=self.request.user)


class AddToWishlistView(generics.CreateAPIView):
    serializer_class = WishlistSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        product = serializer.validated_data['product']

        Wishlist.objects.get_or_create(
            user=self.request.user,
            product=product
        )


class RemoveFromWishlistView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, product_id):
        wishlist_item = Wishlist.objects.filter(
            user=request.user,
            product_id=product_id
        ).first()

        if wishlist_item:
            wishlist_item.delete()
            return Response(
                {'message': 'Product removed from wishlist'},
                status=status.HTTP_200_OK
            )

        return Response(
            {'message': 'Product not found in wishlist'},
            status=status.HTTP_404_NOT_FOUND
        )
