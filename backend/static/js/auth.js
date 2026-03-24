document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const role = document.getElementById('role').value;
            const btn = loginForm.querySelector('button');

            try {
                btn.disabled = true;
                btn.textContent = 'Signing in...';

                // DRF backend expects username in my login serializer, so I'll pass email as username
                // as per typical implementations or simply use the prefix.
                const username = email.split('@')[0];

                const res = await api.login(username, password, role);

                if (res && res.token) {
                    api.setAuth(res.token, res.user);

                    // Redirect based on role
                    if (res.user.role === 'STUDENT') {
                        window.location.href = 'student_dashboard.html';
                    } else if (res.user.role === 'FACULTY') {
                        window.location.href = 'faculty_dashboard.html';
                    } else if (res.user.role === 'ADMIN') {
                        window.location.href = 'admin_dashboard.html';
                    }
                }
            } catch (err) {
                alert(err.data?.non_field_errors?.[0] || 'Login failed. Please check your credentials and role.');
                console.error(err);
            } finally {
                btn.disabled = false;
                btn.textContent = 'Sign in ->';
            }
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const firstName = document.getElementById('first-name').value;
            const lastName = document.getElementById('last-name').value;
            const btn = registerForm.querySelector('button');

            try {
                btn.disabled = true;
                btn.textContent = 'Creating account...';

                const roleEl = document.getElementById('role');
                const selectedRole = roleEl ? roleEl.value : 'STUDENT';

                const username = email.split('@')[0];

                const data = {
                    username,
                    email,
                    password,
                    first_name: firstName,
                    last_name: lastName,
                    role: selectedRole
                };

                const res = await api.register(data);

                if (res && res.token) {
                    api.setAuth(res.token, res.user);

                    if (res.user.role === 'STUDENT') {
                        window.location.href = 'student_dashboard.html';
                    } else if (res.user.role === 'FACULTY') {
                        window.location.href = 'faculty_dashboard.html';
                    } else if (res.user.role === 'ADMIN') {
                        window.location.href = 'admin_dashboard.html';
                    } else {
                        window.location.href = 'index.html';
                    }
                }
            } catch (err) {
                alert('Registration failed. ' + JSON.stringify(err.data || err));
                console.error(err);
            } finally {
                btn.disabled = false;
                btn.textContent = 'Create Account ->';
            }
        });
    }
});
