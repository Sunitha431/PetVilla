
from django.db import models
from django.contrib.auth.models import User
from products.models import Product


class Order(models.Model):

    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Confirmed', 'Confirmed'),
        ('Shipped', 'Shipped'),
        ('Delivered', 'Delivered'),
        ('Cancelled', 'Cancelled'),
    ]

    PAYMENT_CHOICES = [
        ('COD', 'Cash on Delivery'),
        ('CARD', 'Card'),
        ('PHONEPE', 'PhonePe'),
        ('GPAY', 'Google Pay'),
    ]

    PACKAGING_CHOICES = [
        ('STANDARD', 'Standard Packaging'),
        ('GIFT', 'Gift Packaging'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE
    )

    total_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    full_name = models.CharField(
        max_length=150,
        default=''
    )

    phone = models.CharField(
        max_length=15,
        default=''
    )

    address = models.TextField(default='')

    city = models.CharField(
        max_length=100,
        default=''
    )

    state = models.CharField(
        max_length=100,
        default=''
    )

    pincode = models.CharField(
        max_length=10,
        default=''
    )

    payment_method = models.CharField(
        max_length=10,
        choices=PAYMENT_CHOICES,
        default='COD'
    )

    packaging = models.CharField(
        max_length=10,
        choices=PACKAGING_CHOICES,
        default='STANDARD'
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='Pending'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Order {self.id} - {self.user.username}"


class OrderItem(models.Model):

    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Shipped', 'Shipped'),
        ('Delivered', 'Delivered'),
        ('Cancelled', 'Cancelled'),
    ]

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='items'
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE
    )

    # Product snapshot fields
    product_title = models.CharField(
        max_length=255,
        default=''
    )

    product_image = models.URLField(
        max_length=500,
        blank=True,
        default=''
    )

    brand = models.CharField(
        max_length=150,
        blank=True,
        default=''
    )

    unit = models.CharField(
        max_length=100,
        blank=True,
        default=''
    )

    quantity = models.PositiveIntegerField(default=1)

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='Pending'
    )

    def __str__(self):
        return self.product_title or self.product.title
