from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import login, authenticate, logout
from django.contrib.auth.decorators import login_required, user_passes_test
from django.contrib import messages
from django.contrib.auth.forms import AuthenticationForm
from django.contrib.auth import get_user_model
from .forms import StudentRegistrationForm, TeacherCreationForm, TeacherProfileEditForm
from .models import Department

User = get_user_model()

def is_admin(user):
    return user.is_authenticated and user.role == 'ADMIN'

def is_faculty(user):
    return user.is_authenticated and user.role == 'FACULTY'

def is_student(user):
    return user.is_authenticated and user.role == 'STUDENT'

def register_student(request):
    if request.method == 'POST':
        form = StudentRegistrationForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, 'Registration successful. Please wait for admin approval.')
            return redirect('login')
    else:
        form = StudentRegistrationForm()
    return render(request, 'student_management/register.html', {'form': form})

def custom_login(request):
    if request.method == 'POST':
        form = AuthenticationForm(request, data=request.POST)
        if form.is_valid():
            user = form.get_user()
            # Only approved students can login
            if user.role == 'STUDENT' and not user.is_approved:
                messages.error(request, 'Your account has not been approved yet.')
            else:
                login(request, user)
                return redirect('dashboard')
        else:
            messages.error(request, 'Invalid username or password.')
    else:
        form = AuthenticationForm()
    return render(request, 'student_management/login.html', {'form': form})

@login_required
def dashboard_redirect(request):
    if request.user.role == 'ADMIN' or request.user.is_superuser:
        if request.user.is_superuser and request.user.role != 'ADMIN':
            # For createsuperuser
            request.user.role = 'ADMIN'
            request.user.is_approved = True
            request.user.save()
        return redirect('admin_dashboard')
    elif request.user.role == 'FACULTY':
        return redirect('teacher_dashboard')
    elif request.user.role == 'STUDENT':
        return redirect('student_dashboard')
    return redirect('login')

@login_required
@user_passes_test(lambda u: u.role == 'ADMIN' or u.is_superuser)
def admin_dashboard(request):
    if request.method == 'POST':
        if 'add_department' in request.POST:
            name = request.POST.get('name')
            desc = request.POST.get('description', '')
            if name:
                Department.objects.get_or_create(name=name, defaults={'description': desc})
                messages.success(request, f'Department {name} added.')
        
        elif 'add_teacher' in request.POST:
            form = TeacherCreationForm(request.POST)
            if form.is_valid():
                form.save()
                messages.success(request, 'Teacher added successfully.')
            else:
                for msg in form.errors.values():
                    messages.error(request, msg)

        elif 'approve_student' in request.POST:
            student_id = request.POST.get('student_id')
            student = get_object_or_404(User, id=student_id, role='STUDENT')
            student.is_approved = True
            student.save()
            messages.success(request, f'Student {student.username} approved.')
            
        return redirect('admin_dashboard')

    departments = Department.objects.all()
    unapproved_students = User.objects.filter(role='STUDENT', is_approved=False)
    teachers = User.objects.filter(role='FACULTY')
    teacher_form = TeacherCreationForm()

    context = {
        'departments': departments,
        'unapproved_students': unapproved_students,
        'teachers': teachers,
        'teacher_form': teacher_form
    }
    return render(request, 'student_management/admin_dashboard.html', context)

@login_required
@user_passes_test(is_faculty)
def teacher_dashboard(request):
    teacher = request.user
    if request.method == 'POST' and 'edit_profile' in request.POST:
        form = TeacherProfileEditForm(request.POST, instance=teacher)
        if form.is_valid():
            form.save()
            messages.success(request, 'Profile updated successfully.')
            return redirect('teacher_dashboard')
    else:
        form = TeacherProfileEditForm(instance=teacher)

    # View department wise approved students list
    students = User.objects.filter(role='STUDENT', is_approved=True, department=teacher.department)
    
    context = {
        'students': students,
        'profile_form': form,
        'department': teacher.department
    }
    return render(request, 'student_management/teacher_dashboard.html', context)

@login_required
@user_passes_test(is_student)
def student_dashboard(request):
    student = request.user
    # View corresponding department wise student.
    students = User.objects.filter(role='STUDENT', is_approved=True, department=student.department).exclude(id=student.id)
    
    context = {
        'students': students,
        'department': student.department
    }
    return render(request, 'student_management/student_dashboard.html', context)

def custom_logout(request):
    logout(request)
    return redirect('login')
