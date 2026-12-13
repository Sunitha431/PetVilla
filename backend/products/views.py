
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.exceptions import ValidationError
from django.shortcuts import get_object_or_404
from django.db.models import Avg

from .models import Product, Review
from .serializers import ProductSerializer, ReviewSerializer


# ==========================================
# Customer Product List
# ==========================================

class ProductListView(generics.ListAPIView):
    serializer_class = ProductSerializer

    filterset_fields = ['pet_type', 'category', 'brand']
    search_fields = ['title', 'brand', 'category']
    ordering_fields = ['price', 'rating']

    def get_queryset(self):
        user = self.request.user

        if user.is_authenticated:
            return Product.objects.all()

        return Product.objects.filter(is_prescription=False)


# ==========================================
# Seller Product List and Create
# ==========================================

class SellerProductListCreateView(generics.ListCreateAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Product.objects.filter(seller=self.request.user)

    def perform_create(self, serializer):
        serializer.save(seller=self.request.user)


# ==========================================
# Seller Product Update and Delete
# ==========================================

class SellerProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Product.objects.filter(seller=self.request.user)


# ==========================================
# Customer Reviews List
# ==========================================

class ProductReviewListView(generics.ListAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        product_id = self.kwargs['product_id']

        return Review.objects.filter(
            product_id=product_id
        ).order_by('-created_at')


# ==========================================
# Customer Add Review
# ==========================================

class AddProductReviewView(generics.CreateAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        product = get_object_or_404(
            Product,
            id=self.kwargs['product_id']
        )

        existing_review = Review.objects.filter(
            product=product,
            user=self.request.user
        ).exists()

        if existing_review:
            raise ValidationError(
                {"detail": "You have already reviewed this product."}
            )

        # Save Customer Review
        serializer.save(
            user=self.request.user,
            product=product
        )

        # Get all reviews for this product
        reviews = Review.objects.filter(product=product)

        # Calculate Average Rating
        average_rating = reviews.aggregate(
            Avg('rating')
        )['rating__avg']

        # Update Product Rating
        product.rating = average_rating or 0

        # Update Total Reviews
        product.total_reviews = reviews.count()

        product.save(
            update_fields=['rating', 'total_reviews']
        )
