from django.shortcuts import render
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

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
    hospital = get_object_or_404(Hospital, pk=pk)
    bed_type = request.data.get('bed_type')
    if bed_type == 'ICU':
        if hospital.available_icu_beds > 0:
            hospital.available_icu_beds -= 1
            hospital.save()
        else:
            return Response({'error': 'No available ICU beds'}, status=400)
    elif bed_type == 'GENERAL':
        if hospital.available_general_beds > 0:
            hospital.available_general_beds -= 1
            hospital.save()
        else:
            return Response({'error': 'No available General beds'}, status=400)
    else:                                           
        return Response({'error': 'Invalid bed type'}, status=400)  
    serializer = HospitalSerializer(hospital)
    return Response(serializer.data)

channel_layer = get_channel_layer()
async_to_sync(channel_layer.group_send)(
    'pulse_live_stream',
    {
        'type': 'broadcast_event',
        'payload': {
            'event': 'HOSPITAL_UPDATED',
        }
    }
)        