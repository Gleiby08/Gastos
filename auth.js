document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const adminLoginForm = document.getElementById('admin-login-form');
    const showLoginBtn = document.getElementById('show-login');
    const showRegisterBtn = document.getElementById('show-register');
    const showAdminLoginBtn = document.getElementById('show-admin-login');
    const loginError = document.getElementById('login-error');
    const registerError = document.getElementById('register-error');
    const adminLoginError = document.getElementById('admin-login-error');
    const linkToRegister = document.getElementById('link-to-register');

    const forms = [loginForm, registerForm, adminLoginForm];
    const buttons = [showLoginBtn, showRegisterBtn, showAdminLoginBtn];

    function setActiveTab(activeIndex) {
        buttons.forEach((button, index) => {
            if (index === activeIndex) {
                button.classList.add('border-blue-500', 'text-blue-600');
                button.classList.remove('text-gray-500');
            } else {
                button.classList.remove('border-blue-500', 'text-blue-600');
                button.classList.add('text-gray-500');
            }
        });
        forms.forEach((form, index) => {
            if (index === activeIndex) {
                form.classList.add('active');
            } else {
                form.classList.remove('active');
            }
        });
    }

    // Cambiar entre formularios
    showLoginBtn.addEventListener('click', () => {
        setActiveTab(0);
    });

    showRegisterBtn.addEventListener('click', () => {
        setActiveTab(1);
    });

    showAdminLoginBtn.addEventListener('click', () => {
        setActiveTab(2);
    });

    // Enlace de ayuda en el formulario de admin
    linkToRegister.addEventListener('click', (e) => {
        e.preventDefault();
        setActiveTab(1); // Cambia a la pestaña de registro
    });

    // Lógica de Registro
    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        registerError.classList.add('hidden');

        const username = e.target.username.value.trim().toLowerCase();
        const email = `${username}@example.com`; // Firebase Auth requiere un email
        const password = e.target.password.value;

        if (!username || !password) {
            registerError.textContent = 'Usuario y contraseña son requeridos.';
            registerError.classList.remove('hidden');
            return;
        }
        
        const users = JSON.parse(localStorage.getItem('app_users')) || [];
        const userExists = users.some(user => user.username === username);

        if (userExists) {
            registerError.textContent = 'Este nombre de usuario ya existe.';
            registerError.classList.remove('hidden');
        } else {
            // En un sistema real, la contraseña se "hashea" antes de guardarla.
            // Aquí la guardamos en texto plano solo como demostración.
            users.push({ username, password });
            localStorage.setItem('app_users', JSON.stringify(users));
            showToast('¡Cuenta creada con éxito! Ahora puedes iniciar sesión.', 'success');
            setActiveTab(0); // Cambiar a la vista de login de usuario
        }
    });

    // Lógica de Inicio de Sesión
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        loginError.classList.add('hidden');

        const username = e.target.username.value.trim().toLowerCase();
        const password = e.target.password.value;

        const users = JSON.parse(localStorage.getItem('app_users')) || [];
        const foundUser = users.find(user => user.username === username && user.password === password);

        if (foundUser && foundUser.disabled) {
            loginError.textContent = 'Tu cuenta ha sido inhabilitada. Contacta al administrador.';
            loginError.classList.remove('hidden');
            return;
        }

        if (foundUser) {
            if (username === 'admin') {
                loginError.textContent = 'Usa el apartado de Admin para iniciar sesión como administrador.';
                loginError.classList.remove('hidden');
                return;
            }
            sessionStorage.setItem('currentUser', username);
            window.location.href = 'gastos-app.html';
        } else {
            loginError.classList.remove('hidden');
        }
    });

    // Lógica de Inicio de Sesión de Admin
    adminLoginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        adminLoginError.classList.add('hidden');

        const username = e.target.username.value.trim().toLowerCase();
        const password = e.target.password.value;

        if (username !== 'admin') {
            adminLoginError.textContent = 'Este formulario es solo para el administrador.';
            adminLoginError.classList.remove('hidden');
            return;
        }
        
        const users = JSON.parse(localStorage.getItem('app_users')) || [];
        const foundUser = users.find(user => user.username === 'admin' && user.password === password);

        if (foundUser) {
            sessionStorage.setItem('currentUser', 'admin');
            window.location.href = 'admin.html';
        } else {
            adminLoginError.classList.remove('hidden');
        }
    });

    // Si el usuario ya ha iniciado sesión, redirigirlo a la app
    if (sessionStorage.getItem('currentUser')) {
        if (sessionStorage.getItem('currentUser') === 'admin') {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'gastos-app.html';
        }
    } else {
        // Comprobar si hay un mensaje de error de autenticación para mostrar
        const authError = sessionStorage.getItem('auth_error');
        if (authError) {
            showToast(authError, 'error', 5000);
            sessionStorage.removeItem('auth_error'); // Limpiar el mensaje después de mostrarlo
        }
    }
});