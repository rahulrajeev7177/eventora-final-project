import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'eventora_project.settings')
django.setup()

from django.contrib.auth import get_user_model
from student_management.models import Department
from django.test import Client

User = get_user_model()

def run_tests():
    print("Running Tests...")
    
    # Clean DB
    User.objects.all().delete()
    Department.objects.all().delete()

    # Create Department
    dept_cs = Department.objects.create(name="Computer Science", description="CS Dept")
    dept_ee = Department.objects.create(name="Electrical Engineering", description="EE Dept")
    
    # Create Admin
    admin = User.objects.create_superuser(username="admin", email="admin@mail.com", password="password")
    admin.role = 'ADMIN'
    admin.save()
    
    # Create Teacher
    teacher = User.objects.create_user(username="teacher", password="password", role="FACULTY", department=dept_cs, is_approved=True)

    # Create Students
    student1 = User.objects.create_user(username="student1", password="password", role="STUDENT", department=dept_cs, is_approved=False)
    student2 = User.objects.create_user(username="student2", password="password", role="STUDENT", department=dept_cs, is_approved=True)
    student3 = User.objects.create_user(username="student3", password="password", role="STUDENT", department=dept_ee, is_approved=True)

    c = Client()
    
    # Test Unapproved Student Login
    print("Testing unapproved student login...")
    response = c.post('/login/', {'username': 'student1', 'password': 'password'})
    print(response.content.decode()[-100:]) # Check if error message is present
    if 'Your account has not been approved yet.' in response.content.decode():
        print("PASS: Unapproved student blocked.")
    else:
        print("FAIL: Unapproved student logged in.")

    # Test Approved Student Login
    print("Testing approved student login...")
    response = c.post('/login/', {'username': 'student2', 'password': 'password'})
    if response.status_code == 302 and response.url == '/dashboard/':
        print("PASS: Approved student logged in.")
    else:
        print("FAIL: Approved student login failed.")

    # Test Admin Login and Approve Student
    c.login(username="admin", password="password")
    response = c.post('/dashboard/admin/', {'approve_student': '', 'student_id': student1.id})
    if response.status_code == 302:
        student1.refresh_from_db()
        if student1.is_approved:
            print("PASS: Admin approved student.")
        else:
            print("FAIL: Admin failed to approve student.")
    else:
        print("FAIL: Admin approve request failed.", response.status_code)

    # Test Teacher View Students
    c.login(username="teacher", password="password")
    response = c.get('/dashboard/teacher/')
    content = response.content.decode()
    if 'student1' in content and 'student2' in content and 'student3' not in content:
        print("PASS: Teacher sees correct students.")
    else:
        print("FAIL: Teacher viewing students failed.")

    # Test Student View Students
    c.login(username="student2", password="password")
    response = c.get('/dashboard/student/')
    content = response.content.decode()
    if 'student1' in content and 'student2' not in content: # Shouldn't see self in classmates list
        print("PASS: Student sees correct classmates.")
    else:
        print("FAIL: Student viewing classmates failed.")
        print(content)

if __name__ == '__main__':
    run_tests()
