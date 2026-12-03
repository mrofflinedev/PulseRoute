from django.urls import path
from . import views

urlpatterns = [
    path('', views.list_hospital, name='list_hospitals'),
    path('<int:pk>/release-bed/', views.release_bed, name='release_bed'),
]
