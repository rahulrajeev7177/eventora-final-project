from rest_framework import serializers
from .models import Venue, Event, EventRegistration, VolunteerRequest, Attendance, ResourceBooking
from users.serializers import UserSerializer

class ResourceBookingSerializer(serializers.ModelSerializer):
    faculty = UserSerializer(read_only=True)
    
    class Meta:
        model = ResourceBooking
        fields = '__all__'
        read_only_fields = ('faculty',)

class VenueSerializer(serializers.ModelSerializer):
    class Meta:
        model = Venue
        fields = '__all__'

class EventSerializer(serializers.ModelSerializer):
    creator = UserSerializer(read_only=True)
    venue_details = VenueSerializer(source='venue', read_only=True)

    class Meta:
        model = Event
        fields = '__all__'
        read_only_fields = ('creator', 'status')

class EventRegistrationSerializer(serializers.ModelSerializer):
    student = UserSerializer(read_only=True)
    event_details = EventSerializer(source='event', read_only=True)

    class Meta:
        model = EventRegistration
        fields = '__all__'
        read_only_fields = ('student',)

class VolunteerRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = VolunteerRequest
        fields = '__all__'

class AttendanceSerializer(serializers.ModelSerializer):
    student = UserSerializer(read_only=True)

    class Meta:
        model = Attendance
        fields = '__all__'
        read_only_fields = ('student',)
