
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from products.models import Product


class Command(BaseCommand):
    help = "Create sample PetVilla products"

    def handle(self, *args, **kwargs):

        seller, created = User.objects.get_or_create(
            username="Priya",
            defaults={"email": "priya@petvilla.com"}
        )

        if created:
            seller.set_password("secret123")
            seller.save()

        products = [
            ("Pedigree Adult Dog Food", "Pedigree", "1 kg", "Dog", "Dog Supplies", 450),
            ("Drools Puppy Food", "Drools", "1 kg", "Dog", "Dog Supplies", 350),
            ("Dog Chew Toy", "PetToy", "1 piece", "Dog", "Dog Supplies", 199),
            ("Dog Shampoo", "Himalaya", "200 ml", "Dog", "Grooming & Hygiene", 220),
            ("Cat Food", "Whiskas", "1 kg", "Cat", "Cat Supplies", 550),
            ("Cat Litter", "Me-O", "5 kg", "Cat", "Cat Supplies", 399),
            ("Cat Toy Ball", "PetToy", "1 piece", "Cat", "Cat Supplies", 99),
            ("Pet Grooming Brush", "PetCare", "1 piece", "Dog", "Grooming & Hygiene", 180),
            ("Pet Multivitamin", "PetHealth", "30 tablets", "Dog", "Health & Wellness", 299),
            ("Bird Seeds", "BirdCare", "500 g", "Bird", "Small Pet & Bird Supplies", 150),
        ]

        for item in products:
            Product.objects.get_or_create(
                title=item[0],
                defaults={
                    "brand": item[1],
                    "unit": item[2],
                    "pet_type": item[3],
                    "category": item[4],
                    "price": item[5],
                    "seller": seller,
                    "availability": True,
                }
            )

        self.stdout.write(
            self.style.SUCCESS("PetVilla sample products created successfully!")
        )
