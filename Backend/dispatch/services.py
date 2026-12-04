import math
import requests
from django.db import transaction
from hospitals.models import Hospital

def calculate_haversine_km(lat1, lon1, lat2, lon2):
    R = 6371.0
    lat1_r, lon1_r = math.radians(float(lat1)), math.radians(float(lon1))
    lat2_r, lon2_r = math.radians(float(lat2)), math.radians(float(lon2))

    dlat = lat2_r - lat1_r
    dlon = lon2_r - lon1_r

    a = math.sin(dlat / 2)**2 + math.cos(lat1_r) * math.cos(lat2_r) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def get_osrm_route(start_lat, start_lng, end_lat, end_lng):
    url = (
        "https://router.project-osrm.org/"
        f"route/v1/driving/{start_lng},{start_lat};{end_lng},{end_lat}"
        "?overview=full&geometries=geojson"
    )
    try:
        response = requests.get(url, timeout=4)
        response.raise_for_status()
        data = response.json()
        if data.get("code") == "Ok" and data.get("routes"):
            route = data["routes"][0]
            eta_minutes = max(1, round(route["duration"] / 60))
            leaflet_coords = [[coord[1], coord[0]] for coord in route["geometry"]["coordinates"]]
            return eta_minutes, leaflet_coords
    except Exception:
        pass

    km = calculate_haversine_km(start_lat, start_lng, end_lat, end_lng)
    eta_minutes = max(2, round((km / 40.0) * 60))
    fallback_coords = [
        [float(start_lat), float(start_lng)],
        [float(end_lat), float(end_lng)],
    ]
    return eta_minutes, fallback_coords

def match_and_lock_hospital(incident, vitals_dict):
    with transaction.atomic():
        if incident.severity == 'CRITICAL':
            candidates = Hospital.objects.select_for_update().filter(available_icu_beds__gt=0)
        elif incident.severity == 'MODERATE':
            candidates = Hospital.objects.select_for_update().filter(available_general_beds__gt=0)
        else:
            candidates = Hospital.objects.select_for_update().none()

        best_hospital = None
        best_eta = float('inf')
        best_route = []

        for hosp in candidates:
            eta, route_coords = get_osrm_route(
                incident.pickup_lat, incident.pickup_lng,
                hosp.latitude, hosp.longitude
            )
            if eta < best_eta:
                best_eta = eta
                best_hospital = hosp
                best_route = route_coords

        if best_hospital:
            if incident.severity == 'CRITICAL' and best_hospital.available_icu_beds > 0:
                best_hospital.available_icu_beds -= 1
                best_hospital.save(update_fields=['available_icu_beds'])
            elif incident.severity == 'MODERATE' and best_hospital.available_general_beds > 0:
                best_hospital.available_general_beds -= 1
                best_hospital.save(update_fields=['available_general_beds'])

        incident.patient_vitals = vitals_dict
        incident.destination_hospital = best_hospital
        incident.eta_minutes = best_eta if best_hospital else 10
        incident.route_geometry = best_route
        incident.status = 'EN_ROUTE_HOSPITAL'
        incident.save()

        if incident.assigned_ambulance:
            incident.assigned_ambulance.status = 'TRANSPORTING'
            incident.assigned_ambulance.save()

        return incident
