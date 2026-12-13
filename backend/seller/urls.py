
from django.urls import path

from .views import (
    SellerRegistrationView,
    SellerLoginView,
    SellerDashboardView,
    SellerOrdersView,
    SellerUpdateOrderStatusView,
    SellerDashboardStatsView
)

urlpatterns = [
    path('register/', SellerRegistrationView.as_view(), name='seller-register'),
    path('login/', SellerLoginView.as_view(), name='seller-login'),
    path('dashboard/', SellerDashboardView.as_view(), name='seller-dashboard'),
    path('orders/', SellerOrdersView.as_view(), name='seller-orders'),
    path(
        'orders/<int:order_item_id>/status/',
        SellerUpdateOrderStatusView.as_view(),
        name='seller-update-order-status'
    ),
    path(
        'dashboard/stats/',
        SellerDashboardStatsView.as_view(),
        name='seller-dashboard-stats'
    ),
]
