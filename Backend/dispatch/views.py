from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from .models import Ambulance, EmergencyIncident
from .serializers import AmbulanceSerializer, EmergencyIncidentSerializer
from .services import calculate_haversine_km, match_and_lock_hospital

def notify_live_stream(event_name, extra_data=None):
    channel_layer = get_channel_layer()
    payload = {'event': event_name}
    if extra_data:
        payload.update(extra_data)
    async_to_sync(channel_layer.group_send)(
        'pulse_live_stream',
        {'type': 'broadcast_event', 'payload': payload}
    )

@api_view(['GET'])
def list_ambulances(request):
    ambulances = Ambulance.objects.all()
    return Response(AmbulanceSerializer(ambulances, many=True).data)

@api_view(['GET'])
def list_incidents(request):
    incidents = EmergencyIncident.objects.exclude(status='COMPLETED').order_by('-created_at')
    return Response(EmergencyIncidentSerializer(incidents, many=True).data)

@api_view(['POST'])
def create_incident(request):
    pickup_lat = request.data.get('pickup_lat')
    pickup_lng = request.data.get('pickup_lng')
    caller_phone = request.data.get('caller_phone', '0700000000')
    severity = request.data.get('severity', 'CRITICAL')

    idle_ambulances = Ambulance.objects.filter(status='IDLE')
    nearest_amb = None
    shortest_dist = float('inf')

    for amb in idle_ambulances:
        dist = calculate_haversine_km(pickup_lat, pickup_lng, amb.current_latitude, amb.current_longitude)
        if dist < shortest_dist:
            shortest_dist = dist
            nearest_amb = amb

    incident = EmergencyIncident.objects.create(
        caller_phone=caller_phone,
        pickup_lat=pickup_lat,
        pickup_lng=pickup_lng,
        severity=severity,
        assigned_ambulance=nearest_amb,
        status='ASSIGNED' if nearest_amb else 'PENDING'
    )

    if nearest_amb:
        nearest_amb.status = 'EN_ROUTE_PICKUP'
        nearest_amb.save()

    serialized = EmergencyIncidentSerializer(incident).data
    notify_live_stream('INCIDENT_CREATED', {'incident': serialized})
    return Response(serialized, status=status.HTTP_201_CREATED)

@api_view(['POST'])
def submit_triage(request, pk):
    incident = get_object_or_404(EmergencyIncident, pk=pk)
    vitals = request.data.get('patient_vitals', {})
    severity = request.data.get('severity', incident.severity)
    incident.severity = severity

    updated_incident = match_and_lock_hospital(incident, vitals)
    serialized = EmergencyIncidentSerializer(updated_incident).data
    notify_live_stream('TRIAGE_COMPLETED', {'incident': serialized})
    return Response(serialized)

@api_view(['POST'])
def complete_incident(request, pk):
    incident = get_object_or_404(EmergencyIncident, pk=pk)
    incident.status = 'COMPLETED'
    incident.save()

    if incident.assigned_ambulance:
        if incident.destination_hospital:
            incident.assigned_ambulance.current_latitude = incident.destination_hospital.latitude
            incident.assigned_ambulance.current_longitude = incident.destination_hospital.longitude
        incident.assigned_ambulance.status = 'IDLE'
        incident.assigned_ambulance.save()

    notify_live_stream('INCIDENT_COMPLETED', {'incident_id': incident.id})
    return Response({'status': 'COMPLETED'})
