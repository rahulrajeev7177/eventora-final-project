from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Venue, Event, EventRegistration, VolunteerRequest, Attendance, ResourceBooking
from .serializers import (
    VenueSerializer, EventSerializer, EventRegistrationSerializer, 
    VolunteerRequestSerializer, AttendanceSerializer, ResourceBookingSerializer
)

class IsAdminUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user and getattr(request.user, 'role', '') == 'ADMIN'

class IsFacultyUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user and getattr(request.user, 'role', '') == 'FACULTY'

class ResourceBookingViewSet(viewsets.ModelViewSet):
    queryset = ResourceBooking.objects.all()
    serializer_class = ResourceBookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(faculty=self.request.user)

class VenueViewSet(viewsets.ModelViewSet):
    queryset = Venue.objects.all()
    serializer_class = VenueSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [permissions.IsAuthenticated(), IsAdminUser()]
        return [permissions.IsAuthenticated()]

class EventViewSet(viewsets.ModelViewSet):
    queryset = Event.objects.all()
    serializer_class = EventSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [permissions.IsAuthenticated()] # custom logic in perform_create
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(creator=self.request.user, status='PENDING')

    @action(detail=True, methods=['post'], permission_classes=[IsAdminUser])
    def approve(self, request, pk=None):
        event = self.get_object()
        event.status = 'APPROVED'
        event.save()
        return Response({'status': 'event approved'})

    @action(detail=True, methods=['post'], permission_classes=[IsAdminUser])
    def reject(self, request, pk=None):
        event = self.get_object()
        event.status = 'REJECTED'
        event.save()
        return Response({'status': 'event rejected'})

    @action(detail=True, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def registered_students(self, request, pk=None):
        event = self.get_object()
        if event.creator != request.user and getattr(request.user, 'role', '') != 'ADMIN':
            return Response({"error": "Not authorized."}, status=403)
        
        registrations = EventRegistration.objects.filter(event=event)
        data = []
        for reg in registrations:
            attendance = Attendance.objects.filter(student=reg.student, event=event).first()
            data.append({
                'student_id': reg.student.id,
                'student_name': f"{reg.student.first_name} {reg.student.last_name}".strip() or reg.student.username,
                'student_email': reg.student.email,
                'is_present': attendance.is_present if attendance else False
            })
        return Response(data)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def mark_attendance(self, request, pk=None):
        event = self.get_object()
        if event.creator != request.user and getattr(request.user, 'role', '') != 'ADMIN':
            return Response({"error": "Only the event creator or admin can mark attendance."}, status=403)
        
        student_id = request.data.get('student_id')
        is_present = request.data.get('is_present', True)
        
        from django.contrib.auth import get_user_model
        User = get_user_model()
        try:
            student = User.objects.get(id=student_id)
        except User.DoesNotExist:
            return Response({"error": "Student not found."}, status=404)
        
        # Check if student is actually registered
        if not EventRegistration.objects.filter(student=student, event=event).exists():
            return Response({"error": "Student is not registered for this event."}, status=400)
            
        attendance, created = Attendance.objects.update_or_create(
            student=student, event=event,
            defaults={'is_present': is_present}
        )
        return Response({"status": "Attendance updated."})

class EventRegistrationViewSet(viewsets.ModelViewSet):
    queryset = EventRegistration.objects.all()
    serializer_class = EventRegistrationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)
        # Update spots available
        event = serializer.validated_data['event']
        if event.spots_available > 0:
            event.spots_available -= 1
            event.save()

class VolunteerRequestViewSet(viewsets.ModelViewSet):
    queryset = VolunteerRequest.objects.all()
    serializer_class = VolunteerRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

class AttendanceViewSet(viewsets.ModelViewSet):
    queryset = Attendance.objects.all()
    serializer_class = AttendanceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)
