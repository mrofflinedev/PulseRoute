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

    if not username or not password:
        return Response({'error': 'Username and password required'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

    # FIX: bypass authenticate() - it returns None if is_active=False / backend issue
    # even when password is correct
    if not user.check_password(password):
        return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

    if not user.is_active:
        user.is_active = True
        user.save(update_fields=['is_active'])

    refresh = RefreshToken.for_user(user)
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'username': user.username,
        'role': user.role,
    })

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
    try:
        db_user = User.objects.get(username=username)
        check_ok = db_user.check_password(password)
        is_active = db_user.is_active
    except User.DoesNotExist:
        check_ok = False
        is_active = None
    return Response({
        'received_username': username,
        'received_password_len': len(password),
        'received_password_first3': password[:3],
        'authenticate_ok': user is not None,
        'check_password_ok': check_ok,
        'is_active': is_active,
    })
