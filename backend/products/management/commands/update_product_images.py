
import csv
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from products.models import Product


class Command(BaseCommand):
    help = "Update only image URLs of the 50 CSV products"

    def handle(self, *args, **options):
        csv_file = Path("petvilla_products_50.csv")

        if not csv_file.exists():
            raise CommandError("Product CSV file not found!")

        with csv_file.open(
            "r", encoding="utf-8-sig", newline=""
        ) as file:
            rows = list(csv.DictReader(file))

        if len(rows) != 50:
            raise CommandError(
                f"Expected 50 CSV products, found {len(rows)}"
            )

        updates = []

        for row in rows:
            product = Product.objects.filter(
                title=row["title"].strip(),
                brand=row["brand"].strip()
            ).first()

            if product is None:
                raise CommandError(
                    f"Product not found: {row['title']}"
                )

            url = row["imageUrl"].strip()

            if not url.startswith(("https://", "http://")):
                raise CommandError(
                    f"Invalid image URL: {row['title']}"
                )

            updates.append((product, url))

        with transaction.atomic():
            for product, url in updates:
                product.imageUrl = url
                product.save(update_fields=["imageUrl"])

        self.stdout.write(self.style.SUCCESS(
            f"Successfully updated {len(updates)} product images."
        ))
        self.stdout.write("Only imageUrl fields were changed.")
