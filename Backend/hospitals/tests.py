from django.test import TestCase
from rest_framework.test import APIClient

from .models import Hospital


class HospitalBedTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.hospital = Hospital.objects.create(
            name='Test Hospital',
            location_name='Test Town',
            latitude=-0.527300,
            longitude=34.457100,
            total_icu_beds=2,
            available_icu_beds=1,
            total_general_beds=4,
            available_general_beds=3,
        )

    def test_release_bed_increases_available_inventory(self):
        response = self.client.post(
            f'/api/hospitals/{self.hospital.id}/release-bed/',
            {'bed_type': 'ICU'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.hospital.refresh_from_db()
        self.assertEqual(self.hospital.available_icu_beds, 2)

    def test_release_bed_rejects_full_inventory(self):
        self.hospital.available_general_beds = self.hospital.total_general_beds
        self.hospital.save(update_fields=['available_general_beds'])

        response = self.client.post(
            f'/api/hospitals/{self.hospital.id}/release-bed/',
            {'bed_type': 'GENERAL'},
            format='json',
        )

        self.assertEqual(response.status_code, 400)
