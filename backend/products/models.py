
from django.db import models


class Product(models.Model):
    title = models.CharField(max_length=200)
    brand = models.CharField(max_length=100)
    unit = models.CharField(max_length=100)

    pet_type = models.CharField(max_length=50)
    category = models.CharField(max_length=100)

    price = models.DecimalField(max_digits=10, decimal_places=2)

    imageUrl = models.URLField(max_length=500, blank=True)

    rating = models.FloatField(default=0)
    total_reviews = models.PositiveIntegerField(default=0)

    availability = models.BooleanField(default=True)
    stock_quantity = models.PositiveIntegerField(default=0)

    prescription_note = models.TextField(blank=True)
    is_prescription = models.BooleanField(default=False)

    seller = models.ForeignKey(
        'auth.User',
        on_delete=models.CASCADE,
        null=True,
        blank=True
    )

    def __str__(self):
        return self.title


class Review(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='product_reviews'
    )

    user = models.ForeignKey(
        'auth.User',
        on_delete=models.CASCADE
    )

    rating = models.PositiveIntegerField()

    comment = models.TextField()

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('product', 'user')

    def __str__(self):
        return f"{self.user.username} - {self.product.title} - {self.rating}"
