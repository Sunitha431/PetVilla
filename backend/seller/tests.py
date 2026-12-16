from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Seller


class SellerRegistrationTests(APITestCase):
    def test_duplicate_username_returns_validation_error(self):
        User.objects.create_user(
            username='existing-seller',
            email='existing@example.com',
            password='test-password'
        )

        response = self.client.post(
            '/api/seller/register/',
            {
                'username': 'existing-seller',
                'email': 'new@example.com',
                'password': 'test-password',
                'shop_name': 'New Shop',
                'phone': '1234567890',
                'address': 'Test address',
            },
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', response.data)
        self.assertEqual(Seller.objects.count(), 0)
