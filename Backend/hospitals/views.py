from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db import transaction
from rest_framework import status

from .models import Hospital
from .serializers import HospitalSerializer

# Create your views here.


@api_view(['GET'])
def list_hospital(request):
    hospitals = Hospital.objects.all()
    serializer = HospitalSerializer(hospitals, many=True)
    return Response(serializer.data)

@api_view(['POST'])
def release_bed(request, pk):
    bed_type = request.data.get('bed_type')
    if bed_type not in ('ICU', 'GENERAL'):
        return Response({'error': 'Invalid bed type'}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        hospital = get_object_or_404(Hospital.objects.select_for_update(), pk=pk)

        if bed_type == 'ICU':
            if hospital.available_icu_beds >= hospital.total_icu_beds:
                return Response({'error': 'ICU bed inventory is already full'}, status=status.HTTP_400_BAD_REQUEST)
            hospital.available_icu_beds += 1
            hospital.save(update_fields=['available_icu_beds'])
        else:
            if hospital.available_general_beds >= hospital.total_general_beds:
                return Response({'error': 'General bed inventory is already full'}, status=status.HTTP_400_BAD_REQUEST)
            hospital.available_general_beds += 1
            hospital.save(update_fields=['available_general_beds'])

    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        'pulse_live_stream',
        {
            'type': 'broadcast_event',
            'payload': {'event': 'HOSPITAL_UPDATED'},
        },
    )
    return Response(HospitalSerializer(hospital).data)