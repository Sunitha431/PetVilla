
import os
import django
import csv

# Django settings setup
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from products.models import Product


def img(photo_id):
    return (
        f"https://images.unsplash.com/{photo_id}"
        "?auto=format&fit=crop&w=700&q=80"
    )


# Only products with broken loremflickr images
targets = list(
    Product.objects.filter(
        id__gte=13,
        id__lte=62,
        imageUrl__contains="loremflickr"
    ).order_by("id")
)

# Safety check
if len(targets) != 50:
    print("STOP: Expected 50 products, found:", len(targets))
    raise SystemExit

# Backup existing image URLs
with open(
    "product_image_urls_backup.csv",
    "w",
    newline="",
    encoding="utf-8"
) as f:
    writer = csv.writer(f)
    writer.writerow(["id", "title", "old_imageUrl"])

    for p in targets:
        writer.writerow([p.id, p.title, p.imageUrl])


# Category-wise image URLs
groups = [
    (range(13, 23), img("photo-1695023267130-c5bcdfd151d5")),
    (range(23, 33), img("photo-1750801520104-2d90d8db9a45")),
    (range(33, 43), img("photo-1715797163875-fe116d42fb42")),
    (range(43, 51), img("photo-1727510190155-51abda425a82")),
    ([51, 52, 57], img("photo-1667716705760-233650f8f3fe")),
    ([53, 54, 55], img("photo-1695023267130-c5bcdfd151d5")),
    ([56], img("photo-1774790479490-dbf0f3a7fb60")),
    ([58], img("photo-1701252969717-116738063b4b")),
    ([59, 60], img("photo-1712804995181-53405b86f476")),
    ([61, 62], img("photo-1786506657275-d35919862c93")),
]


# Update only the 50 broken-image products
total = 0

for ids, url in groups:
    updated = Product.objects.filter(
        id__in=list(ids),
        imageUrl__contains="loremflickr"
    ).update(imageUrl=url)

    total += updated


print("Images updated:", total)
print("Backup saved: product_image_urls_backup.csv")
print("Existing 12 products were not changed.")
