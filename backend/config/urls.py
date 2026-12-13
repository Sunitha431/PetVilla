
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/products/', include('products.urls')),
    path('api/users/', include('users.urls')),
    path('api/', include('cart.urls')),
    path('api/', include('orders.urls')),
    path('api/seller/', include('seller.urls')),
    path('api/', include('wishlist.urls')),
]
