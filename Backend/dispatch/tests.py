from unittest.mock import patch

from django.test import TestCase
from rest_framework.test import APIClient

from dispatch.models import EmergencyIncident
from hospitals.models import Hospital


class DispatchTriageTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.hospital = Hospital.objects.create(
            name='ICU Hospital',
            location_name='Test Town',
            latitude=-0.527300,
            longitude=34.457100,
            total_icu_beds=2,
            available_icu_beds=1,
            total_general_beds=4,
            available_general_beds=3,
        )

    @patch('dispatch.services.get_osrm_route', return_value=(10, [[-0.52, 34.45], [-0.527300, 34.457100]]))
    def test_critical_triage_reserves_icu_bed(self, _get_route):
        incident = EmergencyIncident.objects.create(
            caller_phone='0700000000',
            pickup_lat=-0.520000,
            pickup_lng=34.450000,
            severity='CRITICAL',
        )

        response = self.client.post(
            f'/api/dispatch/incidents/{incident.id}/triage/',
            {'severity': 'CRITICAL', 'patient_vitals': {'pulse': '118'}},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        incident.refresh_from_db()
        self.hospital.refresh_from_db()
        self.assertEqual(incident.destination_hospital, self.hospital)
        self.assertEqual(self.hospital.available_icu_beds, 0)

    def test_create_incident_rejects_invalid_coordinates(self):
        response = self.client.post(
            '/api/dispatch/incidents/create/',
            {'pickup_lat': 'invalid', 'pickup_lng': '34.45', 'severity': 'CRITICAL'},
            format='json',
        )

        self.assertEqual(response.status_code, 400)
