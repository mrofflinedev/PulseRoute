from django.urls import path
from . import views
urlpatterns = [
    path('ambulances/', views.list_ambulances, name='list_ambulances'),
    path('incidents/', views.list_incidents, name='list_incidents'),
    path('incidents/create/', views.create_incident, name='create_incident'),
    path('incidents/<int:pk>/triage/', views.submit_triage, name='submit_triage'),
    path('incidents/<int:pk>/complete/', views.complete_incident, name='complete_incident'),
    
]