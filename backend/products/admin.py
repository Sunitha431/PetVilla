from django.contrib import admin
from .models import Product


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'title',
        'brand',
        'price',
        'stock_quantity',
        'availability',
        'seller',
    )

    list_filter = (
        'category',
        'pet_type',
        'availability',
    )

    search_fields = (
        'title',
        'brand',
    )

    list_editable = (
        'stock_quantity',
        'availability',
    )

    ordering = ('id',)