from django.db import models
from django.conf import settings
from hospitals.models import Hospital

class Ambulance(models.Model):
    STATUS_CHOICES = [
        ('IDLE', 'Idle'),
        ('EN_ROUTE_PICKUP', 'En Route to Pickup'),
        ('TRANSPORTING', 'Transporting Patient'),
    ]

    plate_number = models.CharField(max_length=20, unique=True)
    paramedic = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    current_lat = models.DecimalField(max_digits=9, decimal_places=6)
    current_lng = models.DecimalField(max_digits=9, decimal_places=6)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='IDLE')

    def __str__(self):
        return f"{self.plate_number} ({self.status})"

class EmergencyIncident(models.Model):
    SEVERITY_CHOICES = [
        ('CRITICAL', 'Critical (ICU Required)'),
        ('MODERATE', 'Moderate (General ER)'),
        ('MINOR', 'Minor'),
    ]
    STATUS_CHOICES = [
        ('PENDING', 'Pending Dispatch'),
        ('ASSIGNED', 'Ambulance Assigned'),
        ('EN_ROUTE_HOSPITAL', 'En Route to Hospital'),
        ('COMPLETED', 'Completed'),
    ]

    caller_phone = models.CharField(max_length=20)
    pickup_lat = models.DecimalField(max_digits=9, decimal_places=6)
    pickup_lng = models.DecimalField(max_digits=9, decimal_places=6)
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, default='CRITICAL')
    patient_vitals = models.JSONField(default=dict, blank=True)

    assigned_ambulance = models.ForeignKey(
        Ambulance, on_delete=models.SET_NULL, null=True, blank=True
    )
    destination_hospital = models.ForeignKey(
        Hospital, on_delete=models.SET_NULL, null=True, blank=True
    )

    route_geometry = models.JSONField(default=list, blank=True)
    eta_minutes = models.PositiveIntegerField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Incident #{self.id} - {self.severity} ({self.status})"
