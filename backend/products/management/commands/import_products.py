
import csv
from decimal import Decimal
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from products.models import Product


class Command(BaseCommand):
    help = "Import exactly 50 PetVilla products from CSV"

    def handle(self, *args, **options):
        csv_file = Path("petvilla_products_50.csv")

        if not csv_file.exists():
            raise CommandError("CSV file not found!")

        created = 0
        skipped = 0

        with csv_file.open("r", encoding="utf-8-sig", newline="") as file:
            reader = csv.DictReader(file)
            rows = list(reader)

        if len(rows) != 50:
            raise CommandError(
                f"Expected 50 products, found {len(rows)}"
            )

        for row in rows:
            title = row["title"].strip()
            brand = row["brand"].strip()

            if not title or not brand:
                skipped += 1
                continue

            _, was_created = Product.objects.get_or_create(
                title=title,
                brand=brand,
                defaults={
                    "unit": row["unit"],
                    "pet_type": row["pet_type"],
                    "category": row["category"],
                    "price": Decimal(row["price"]),
                    "imageUrl": row["imageUrl"],
                    "rating": float(row["rating"] or 0),
                    "total_reviews": int(row["total_reviews"] or 0),
                    "availability": row["availability"].lower() == "true",
                    "prescription_note": row["prescription_note"],
                    "is_prescription": row["is_prescription"].lower() == "true",
                }
            )

            if was_created:
                created += 1
            else:
                skipped += 1

        self.stdout.write(self.style.SUCCESS(
            f"Import completed! Added: {created}, Skipped: {skipped}"
        ))

        self.stdout.write(
            f"Total products in database: {Product.objects.count()}"
        )
