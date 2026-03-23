from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    VenueViewSet, EventViewSet, EventRegistrationViewSet,
    VolunteerRequestViewSet, AttendanceViewSet, ResourceBookingViewSet
)

router = DefaultRouter()
router.register(r'venues', VenueViewSet)
router.register(r'events', EventViewSet)
router.register(r'registrations', EventRegistrationViewSet)
router.register(r'volunteers', VolunteerRequestViewSet)
router.register(r'attendance', AttendanceViewSet)
router.register(r'resource-bookings', ResourceBookingViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
