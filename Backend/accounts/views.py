from django.contrib.auth import authenticate
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User

@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    username = str(request.data.get('username', '')).strip()
    password = str(request.data.get('password', ''))

    user = authenticate(username=username, password=password)
    if not user:
        return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

    refresh = RefreshToken.for_user(user)
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'username': user.username,
        'role': user.role,
    })

from rest_framework.decorators import api_view, permission_classes

@api_view(['GET'])
@permission_classes([AllowAny])
def debug_users(request):
    out = []
    for u in User.objects.all():
        out.append({
            'username': u.username,
            'role': u.role,
            'is_active': u.is_active,
            'password_is_Pulse2026': u.check_password('Pulse@2026'),
        })
    return Response({'count': len(out), 'users': out})

@api_view(['POST'])
@permission_classes([AllowAny])
def debug_login(request):
    username = str(request.data.get('username', '')).strip()
    password = str(request.data.get('password', ''))
    user = authenticate(username=username, password=password)
    return Response({
        'received_username': username,
        'received_password_len': len(password),
        'received_password_first3': password[:3],
        'authenticate_ok': user is not None,
    })
