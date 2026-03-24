import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'eventora_project.settings')
django.setup()

from django.contrib.auth import get_user_model
from django.test import Client

User = get_user_model()

def run_tests():
    print("Running Tests for Eventora...")
    
    # Clean DB of test users
    User.objects.filter(username__startswith='test_').delete()

    # Create Admin
    admin = User.objects.create_superuser(username="test_admin", email="admin@mail.com", password="password")
    admin.role = 'ADMIN'
    admin.save()
    
    # Create Faculty
    faculty = User.objects.create_user(username="test_faculty", password="password", role="FACULTY", department="Computer Science")

    # Create Students
    student1 = User.objects.create_user(username="test_student1", password="password", role="STUDENT", department="Computer Science")
    
    c = Client()
    
    # Test Student Login
    print("Testing student login...")
    response = c.post('/api/users/auth/login/', {'username': 'test_student1', 'password': 'password', 'role': 'STUDENT'})
    if response.status_code == 200 and 'token' in response.json():
        print("PASS: Student logged in.")
    else:
        print("FAIL: Student login failed.", response.content)

    # Test Faculty Login
    print("Testing faculty login...")
    response = c.post('/api/users/auth/login/', {'username': 'test_faculty', 'password': 'password', 'role': 'FACULTY'})
    if response.status_code == 200 and 'token' in response.json():
        print("PASS: Faculty logged in.")
    else:
        print("FAIL: Faculty login failed.", response.content)

    print("All tests completed.")

if __name__ == '__main__':
    run_tests()
