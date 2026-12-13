
from django.urls import path
from .views import OrderView, CancelOrderView

urlpatterns = [
    path('orders/', OrderView.as_view(), name='orders'),

    path(
        'orders/<int:order_id>/cancel/',
        CancelOrderView.as_view(),
        name='cancel-order'
    ),
]
