from rest_framework import serializers
from .models import Ambulance, EmergencyIncident

class AmbulanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ambulance
        fields = '__all__'

class EmergencyIncidentSerializer(serializers.ModelSerializer):
    ambulance_plate = serializers.CharField(
        source='assigned_ambulance.plate_number', read_only=True, default=None
    )
    hospital_name = serializers.CharField(
        source='destination_hospital.name', read_only=True, default=None
    )

    class Meta:
        model = EmergencyIncident
        fields = '__all__'
        