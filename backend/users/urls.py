
from django.urls import path

from .views import RegisterView, CustomerProfileView

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView
)


urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),

    path('login/', TokenObtainPairView.as_view(), name='login'),

    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),

    path('profile/', CustomerProfileView.as_view(), name='customer-profile'),
]
