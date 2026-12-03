from django.db import models
from django.conf import settings


# Create your models here.
class Hospital(models.Model):
    name = models.CharField(max_length=150)
    location_name = models.CharField(max_length=150)
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    
    available_general_beds = models.PositiveIntegerField(default=0)
    available_icu_beds = models.PositiveIntegerField(default=0)
    total_general_beds = models.PositiveIntegerField(default=0)
    total_icu_beds = models.PositiveIntegerField(default=0)
    
    has_cardiologist = models.BooleanField(default=False)
    has_trauma_surgeon = models.BooleanField(default=False)
    has_neurology = models.BooleanField(default=False)
    has_orthopedic = models.BooleanField(default=False)
    has_pediatric = models.BooleanField(default=False)
    has_general_surgeon = models.BooleanField(default=False)
    staff_user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, blank=True, null=True, related_name='hospital_staff')
    
    def __str__(self):
        return f"{self.name} - General Beds: {self.available_general_beds}, ICU Beds: {self.available_icu_beds}, Location: {self.location_name}"