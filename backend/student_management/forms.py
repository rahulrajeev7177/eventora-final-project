from django import forms
from django.contrib.auth import get_user_model
from django.contrib.auth.forms import UserCreationForm
from .models import Department

User = get_user_model()

class StudentRegistrationForm(UserCreationForm):
    department = forms.ModelChoiceField(queryset=Department.objects.all(), required=True)
    
    class Meta(UserCreationForm.Meta):
        model = User
        fields = ('username', 'email', 'first_name', 'last_name', 'department')
        
    def save(self, commit=True):
        user = super().save(commit=False)
        user.role = 'STUDENT'
        user.is_approved = False
        if commit:
            user.save()
        return user

class TeacherCreationForm(UserCreationForm):
    department = forms.ModelChoiceField(queryset=Department.objects.all(), required=True)

    class Meta(UserCreationForm.Meta):
        model = User
        fields = ('username', 'email', 'first_name', 'last_name', 'department')
        
    def save(self, commit=True):
        user = super().save(commit=False)
        user.role = 'FACULTY' # Wait, model had 'FACULTY' as role choice for teacher. I will check the users.models.py. role is 'FACULTY'.
        user.is_approved = True # Admin creates teacher, so approved.
        if commit:
            user.save()
        return user

class TeacherProfileEditForm(forms.ModelForm):
    class Meta:
        model = User
        fields = ('email', 'first_name', 'last_name')
