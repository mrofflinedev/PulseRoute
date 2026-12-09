from django.urls import path
from . import views

urlpatterns = [
    path('login/', views.login_view, name='login'),
    path('debug/', views.debug_users, name='debug'),
    path('debug-login/', views.debug_login, name='debug-login'),
]
