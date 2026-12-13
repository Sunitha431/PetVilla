
import os
import re
import time
from pathlib import Path

import requests
from PIL import Image
from io import BytesIO
from ddgs import DDGS

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

import django
django.setup()

from django.apps import apps

# Product model ni automatic-ga identify chestundi
Product = next(
    model for model in apps.get_models()
    if model.__name__ == "Product"
)

ROOT = Path(__file__).resolve().parent.parent
IMAGE_DIR = ROOT / "frontend" / "public" / "product-images"
IMAGE_DIR.mkdir(parents=True, exist_ok=True)

session = requests.Session()
session.headers.update({
    "User-Agent": "Mozilla/5.0"
})

def safe_name(text):
    return re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()

def download_image(product):
    query = safe_name(product.title) + " pet product photo"

    try:
        results = DDGS().images(query, max_results=10)

        for result in results:
            url = result.get("image")
            if not url:
                continue

            try:
                response = session.get(url, timeout=15)
                response.raise_for_status()

                image = Image.open(BytesIO(response.content))
                image.load()

                if image.width < 250 or image.height < 250:
                    continue

                image = image.convert("RGB")
                filename = f"product_{product.id}.jpg"
                image.save(IMAGE_DIR / filename, "JPEG", quality=88)

                product.imageUrl = f"/product-images/{filename}"
                product.save(update_fields=["imageUrl"])

                print(f"SUCCESS: {product.id} - {product.title}")
                return True

            except Exception:
                continue

    except Exception as error:
        print(f"SEARCH ERROR: {product.title} - {error}")

    print(f"NOT FOUND: {product.id} - {product.title}")
    return False


products = Product.objects.filter(
    id__gte=13,
    id__lte=62
).order_by("id")

success = 0
failed = 0

for product in products:
    if download_image(product):
        success += 1
    else:
        failed += 1

    time.sleep(1)

print("\n----- FINAL REPORT -----")
print("Downloaded:", success)
print("Not found:", failed)
print("Image folder:", IMAGE_DIR)
