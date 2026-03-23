from django.urls import path
from .views import RegisterAPI, LoginAPI, UserAPI, UserListAPIView

urlpatterns = [
    path('auth/register/', RegisterAPI.as_view(), name='register'),
    path('auth/login/', LoginAPI.as_view(), name='login'),
    path('auth/user/', UserAPI.as_view(), name='user'),
    path('', UserListAPIView.as_view(), name='user-list'),
]
