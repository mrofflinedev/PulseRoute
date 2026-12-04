from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
import math

from .models import Ambulance, EmergencyIncident
from hospitals.models import Hospital
from .serializers import AmbulanceSerializer, EmergencyIncidentSerializer

def haversine(lat1, lng1, lat2, lng2):
    R = 6371
    dlat = math.radians(float(lat2) - float(lat1))
    dlng = math.radians(float(lng2) - float(lng1))
    a = math.sin(dlat/2)**2 + math.cos(math.radians(float(lat1))) * math.cos(math.radians(float(lat2))) * math.sin(dlng/2)**2
    return R * 2 * math.asin(math.sqrt(a))

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_ambulances(request):
    ambulances = Ambulance.objects.all()
    return Response(AmbulanceSerializer(ambulances, many=True).data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_incidents(request):
    incidents = EmergencyIncident.objects.all().order_by('-created_at')
    return Response(EmergencyIncidentSerializer(incidents, many=True).data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_incident(request):
    pickup_lat = request.data.get('pickup_lat')
    pickup_lng = request.data.get('pickup_lng')
    caller_phone = request.data.get('caller_phone')
    severity = request.data.get('severity', 'CRITICAL')

    if not pickup_lat or not pickup_lng:
        return Response({'error': 'pickup_lat and pickup_lng required'}, status=400)

    idle_ambulances = Ambulance.objects.filter(status='IDLE')
    if not idle_ambulances.exists():
        return Response({'error': 'No IDLE ambulances available'}, status=400)

    nearest = None
    nearest_dist = float('inf')
    for amb in idle_ambulances:
        # FIXED: current_lat / current_lng
        dist = haversine(pickup_lat, pickup_lng, amb.current_lat, amb.current_lng)
        if dist < nearest_dist:
            nearest_dist = dist
            nearest = amb

    hospitals = Hospital.objects.all()
    best_hospital = None
    best_hosp_dist = float('inf')
    for h in hospitals:
        h_lat = getattr(h, 'latitude', None) or getattr(h, 'lat', None)
        h_lng = getattr(h, 'longitude', None) or getattr(h, 'lng', None)
        if h_lat is None:
            continue
        dist = haversine(pickup_lat, pickup_lng, h_lat, h_lng)
        if dist < best_hosp_dist:
            best_hosp_dist = dist
            best_hospital = h

    incident = EmergencyIncident.objects.create(
        caller_phone=caller_phone,
        pickup_lat=pickup_lat,
        pickup_lng=pickup_lng,
        severity=severity,
        assigned_ambulance=nearest,
        destination_hospital=best_hospital,
        status='ASSIGNED',
        eta_minutes=int(nearest_dist * 2) if nearest_dist != float('inf') else None,
    )

    nearest.status = 'EN_ROUTE_PICKUP'
    nearest.save()

    return Response(EmergencyIncidentSerializer(incident).data, status=201)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_triage(request, pk):
    """This was the missing function!"""
    try:
        incident = EmergencyIncident.objects.get(pk=pk)
    except EmergencyIncident.DoesNotExist:
        return Response({'error': 'Incident not found'}, status=404)

    vitals = request.data.get('patient_vitals', request.data.get('vitals', {}))
    severity = request.data.get('severity')

    if vitals:
        incident.patient_vitals = vitals
    if severity:
        incident.severity = severity

    incident.save()
    return Response(EmergencyIncidentSerializer(incident).data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def update_ambulance_location(request, pk):
    try:
        amb = Ambulance.objects.get(pk=pk)
    except Ambulance.DoesNotExist:
        return Response({'error': 'Ambulance not found'}, status=404)

    lat = request.data.get('current_lat') or request.data.get('lat')
    lng = request.data.get('current_lng') or request.data.get('lng')
    if lat:
        amb.current_lat = lat
    if lng:
        amb.current_lng = lng
    amb.save()
    return Response(AmbulanceSerializer(amb).data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def complete_incident(request, pk):
    try:
        incident = EmergencyIncident.objects.get(pk=pk)
    except EmergencyIncident.DoesNotExist:
        return Response({'error': 'Incident not found'}, status=404)

    incident.status = 'COMPLETED'
    incident.save()

    if incident.assigned_ambulance:
        incident.assigned_ambulance.status = 'IDLE'
        incident.assigned_ambulance.save()

    return Response(EmergencyIncidentSerializer(incident).data)