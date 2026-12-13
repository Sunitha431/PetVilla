
from django.urls import path

from .views import (
    ProductListView,
    SellerProductListCreateView,
    SellerProductDetailView,
    ProductReviewListView,
    AddProductReviewView,
)

urlpatterns = [
    # Customer Products
    path('', ProductListView.as_view(), name='product-list'),

    # Seller: View and Add Products
    path(
        'seller/',
        SellerProductListCreateView.as_view(),
        name='seller-product-list-create'
    ),

    # Seller: View, Update and Delete Single Product
    path(
        'seller/<int:pk>/',
        SellerProductDetailView.as_view(),
        name='seller-product-detail'
    ),

    # Customer: View Product Reviews
    path(
        '<int:product_id>/reviews/',
        ProductReviewListView.as_view(),
        name='product-reviews'
    ),

    # Customer: Add Product Review
    path(
        '<int:product_id>/reviews/add/',
        AddProductReviewView.as_view(),
        name='add-product-review'
    ),
]
