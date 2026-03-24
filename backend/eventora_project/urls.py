"""
URL configuration for eventora_project project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.shortcuts import render
from django.views.generic import TemplateView

def home(request):
    return render(request, 'index.html')

urlpatterns = [
    path('', home), 
    path('index.html', TemplateView.as_view(template_name='index.html')),
    path('admin_dashboard.html', TemplateView.as_view(template_name='admin_dashboard.html')),
    path('faculty_dashboard.html', TemplateView.as_view(template_name='faculty_dashboard.html')),
    path('student_dashboard.html', TemplateView.as_view(template_name='student_dashboard.html')),
    path('register.html', TemplateView.as_view(template_name='register.html')),
    path('admin/', admin.site.urls),
    path('api/users/', include('users.urls')),
    path('api/events/', include('events.urls')),
]