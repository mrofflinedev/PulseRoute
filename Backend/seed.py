import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from accounts.models import User
from hospitals.models import Hospital
from dispatch.models import Ambulance

# 1. Create Demo Accounts
dispatcher, _ = User.objects.get_or_create(
    username='dispatch_admin',
    defaults={'role': 'DISPATCHER', 'is_staff': True, 'is_superuser': True, 'is_active': True}
)
dispatcher.role = 'DISPATCHER'
dispatcher.is_staff = True
dispatcher.is_superuser = True
dispatcher.is_active = True
dispatcher.set_password('Pulse@2026')
dispatcher.save()

paramedic, _ = User.objects.get_or_create(
    username='paramedic_01',
    defaults={'role': 'PARAMEDIC', 'is_staff': True, 'is_active': True}
)
paramedic.role = 'PARAMEDIC'
paramedic.is_staff = True
paramedic.is_active = True
paramedic.set_password('Pulse@2026')
paramedic.save()

er_staff, _ = User.objects.get_or_create(
    username='er_homabay',
    defaults={'role': 'HOSPITAL_ADMIN', 'is_staff': True, 'is_active': True}
)
er_staff.role = 'HOSPITAL_ADMIN'
er_staff.is_staff = True
er_staff.is_active = True
er_staff.set_password('Pulse@2026')
er_staff.save()

# 2. Seed Regional Referral Hospitals (9 Counties)
hospitals_data = [
    # Homa Bay County
    ("Homa Bay County Referral Hospital", "Homa Bay Town", -0.527300, 34.457100, 4, 4, 20, 15, True, True, er_staff),
    ("Kendu Adventist Hospital", "Kendu Bay, Homa Bay", -0.369400, 34.643600, 2, 2, 12, 10, True, False, None),
    ("Rachuonyo South Sub-County Hospital", "Oyugis, Homa Bay", -0.509700, 34.736400, 1, 1, 15, 12, False, False, None),
    ("Mbita Sub-County Hospital", "Mbita, Homa Bay", -0.422500, 34.205300, 2, 0, 10, 8, False, False, None),

    # Migori County
    ("Migori County Referral Hospital", "Migori Town", -1.063400, 34.473100, 3, 2, 25, 18, True, False, None),

    # Kisumu County
    ("Jaramogi Oginga Odinga Teaching & Referral Hospital (JOOTRH)", "Kisumu City", -0.089400, 34.772000, 8, 6, 45, 30, True, True, None),

    # Siaya County
    ("Siaya County Referral Hospital", "Siaya Town", 0.061200, 34.288100, 3, 2, 22, 15, True, False, None),

    # Vihiga County (0 ICU beds open for full-capacity testing)
    ("Vihiga County Referral Hospital", "Mbale, Vihiga", 0.078900, 34.722500, 2, 0, 20, 14, False, False, None),

    # Kakamega County
    ("Kakamega County General Teaching & Referral Hospital", "Kakamega Town", 0.273600, 34.751900, 6, 4, 40, 26, True, True, None),

    # Busia County
    ("Busia County Referral Hospital", "Busia Town", 0.460800, 34.111500, 3, 1, 24, 16, True, False, None),

    # Bungoma County
    ("Bungoma County Referral Hospital", "Bungoma Town", 0.569500, 34.558400, 4, 2, 30, 20, True, False, None),

    # Trans Nzoia County
    ("Kitale County Referral Hospital", "Kitale Town", 1.015700, 35.006200, 4, 3, 32, 22, True, False, None),
]

for name, loc, latitude, longitude, t_icu, a_icu, t_gen, a_gen, trauma, cardio, staff in hospitals_data:
    Hospital.objects.get_or_create(
        name=name,
        defaults={
            'location_name': loc,
            'latitude': latitude,
            'longitude': longitude,
            'total_icu_beds': t_icu,
            'available_icu_beds': a_icu,
            'total_general_beds': t_gen,
            'available_general_beds': a_gen,
            'has_trauma_surgeon': trauma,
            'has_cardiologist': cardio,
            'staff_user': staff,
        }
    )

# 3. Seed Regional Ambulances
ambulances_data = [
    ("KDG 101A", paramedic, -0.522000, 34.452000),  # Homa Bay Pier
    ("KDH 204B", None, -0.535000, 34.470000),       # Rodi Kopany / Homa Bay
    ("KDJ 309C", None, -0.538000, 34.448000),       # Arujo / Homa Bay
    ("KDK 412D", None, -0.095000, 34.765000),       # Kisumu City
    ("KDL 518E", None, -1.060000, 34.470000),       # Migori Town
    ("KDM 603F", None, 0.280000, 34.750000),        # Kakamega Town
    ("KDN 715G", None, 0.560000, 34.550000),        # Bungoma / Busia Corridor
    ("KDP 820H", None, 1.012000, 35.002000),        # Kitale, Trans Nzoia
]

for plate, medic, latitude, longitude in ambulances_data:
    Ambulance.objects.get_or_create(
        plate_number=plate,
        defaults={
            'paramedic': medic,
            'current_lat': latitude,
            'current_lng': longitude,
            'status': 'IDLE',
        }
    )

print("Seed complete! 12 regional hospitals across 9 counties and 8 ambulances populated.")
