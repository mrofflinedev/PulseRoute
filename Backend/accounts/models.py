from django.db import models
from django.contrib.auth.models import AbstractUser
# Create your models here.

class User(AbstractUser):
    ROLE_CHOICES = [
        ('HOSPITAL_ADMIN', 'Hospital Admin'),
        ('DISPATCHER', 'Dispatcher'),
        ('PARAMEDIC', 'Paramedic'),
    ]

    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='DISPATCHER')
    phone_number = models.CharField(max_length=15, blank=True)   

    def __str__(self):
        return f"{self.username} ({self.role})"