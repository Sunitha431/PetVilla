
import csv
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from products.models import Product


def img(photo_id):
    return (
        f"https://images.unsplash.com/{photo_id}"
        "?auto=format&fit=crop&w=700&q=80"
    )


class Command(BaseCommand):
    help = "Update only image URLs of the 50 CSV products"

    def handle(self, *args, **options):

        csv_file = Path("petvilla_products_50.csv")

        if not csv_file.exists():
            raise CommandError("Product CSV file not found!")

        groups = [
            (range(0, 10), img("photo-1695023267130-c5bcdfd151d5")),
            (range(10, 20), img("photo-1750801520104-2d90d8db9a45")),
            (range(20, 30), img("photo-1715797163875-fe116d42fb42")),
            (range(30, 38), img("photo-1727510190155-51abda425a82")),
            ([38, 39, 44], img("photo-1667716705760-233650f8f3fe")),
            ([40, 41, 42], img("photo-1695023267130-c5bcdfd151d5")),
            ([43], img("photo-1774790479490-dbf0f3a7fb60")),
            ([45], img("photo-1701252969717-116738063b4b")),
            ([46, 47], img("photo-1712804995181-53405b86f476")),
            ([48, 49], img("photo-1786506657275-d35919862c93")),
        ]

        with csv_file.open(
            "r", encoding="utf-8-sig", newline=""
        ) as file:
            rows = list(csv.DictReader(file))

        if len(rows) != 50:
            raise CommandError(
                f"Expected 50 CSV products, found {len(rows)}"
            )

        image_urls = {}

        for indexes, url in groups:
            for index in indexes:
                image_urls[index] = url

        if len(image_urls) != 50:
            raise CommandError("Image URL mapping is incomplete!")

        updates = []

        for index, row in enumerate(rows):
            product = Product.objects.filter(
                title=row["title"].strip(),
                brand=row["brand"].strip()
            ).first()

            if product is None:
                raise CommandError(
                    f"Product not found: {row['title']}"
                )

            updates.append((product, image_urls[index]))

        with transaction.atomic():
            for product, url in updates:
                product.imageUrl = url
                product.save(update_fields=["imageUrl"])

        self.stdout.write(self.style.SUCCESS(
            f"Successfully updated {len(updates)} product images."
        ))
        self.stdout.write(
            "Only imageUrl fields were changed."
        )
