// Códigos de acceso (en una aplicación real, esto estaría en el servidor)
const ADMIN_CODE = 'jeco5632';

// Clase para manejar los códigos de invitación
class InviteCodeManager {
    constructor() {
        this.storageKey = 'inviteCodes';
    }

    getCodes() {
        const codes = localStorage.getItem(this.storageKey);
        return codes ? JSON.parse(codes) : [];
    }

    saveCode(code, adminEmail) {
        const codes = this.getCodes();
        codes.push({
            code,
            adminEmail,
            createdAt: new Date().toISOString(),
            used: false
        });
        localStorage.setItem(this.storageKey, JSON.stringify(codes));
    }

    validateCode(code) {
        const codes = this.getCodes();
        const inviteCode = codes.find(c => c.code === code && !c.used);
        if (inviteCode) {
            // Marcar el código como usado
            inviteCode.used = true;
            localStorage.setItem(this.storageKey, JSON.stringify(codes));
            return true;
        }
        return false;
    }

    generateCode() {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }
}

// Clase para manejar el almacenamiento de usuarios
class UserStorage {
    constructor() {
        this.storageKey = 'users';
    }

    getUsers() {
        const users = localStorage.getItem(this.storageKey);
        return users ? JSON.parse(users) : [];
    }

    saveUser(user) {
        const users = this.getUsers();
        users.push(user);
        localStorage.setItem(this.storageKey, JSON.stringify(users));
    }

    findUser(email) {
        const users = this.getUsers();
        return users.find(user => user.email === email);
    }
}

// Clase principal para la gestión de usuarios
class UserManager {
    constructor() {
        this.storage = new UserStorage();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Cambio de tabs
        const tabBtns = document.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                tabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        // Formulario de login
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Formulario de registro
        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegister();
        });

        // Habilitar/deshabilitar campo de código de administrador
        document.getElementById('registerRole').addEventListener('change', (e) => {
            const adminCodeInput = document.getElementById('adminCode');
            adminCodeInput.disabled = e.target.value !== 'administrador';
            if (e.target.value !== 'administrador') {
                adminCodeInput.value = '';
            }
        });
    }

    handleLogin() {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        const user = this.storage.findUser(email);

        if (user && user.password === password) {
            // Asegurarnos de que toda la información del usuario se guarde
            const sessionUser = {
                ...user,
                // Asegurarnos de que el código de invitación esté incluido para administradores
                inviteCode: user.inviteCode || null
            };
            // Guardar información de la sesión
            sessionStorage.setItem('currentUser', JSON.stringify(sessionUser));
            // Redirigir a la página principal
            window.location.href = 'index.html';
        } else {
            alert('Email o contraseña incorrectos');
        }
    }

    handleRegister() {
        const name = document.getElementById('registerName').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const role = document.getElementById('registerRole').value;
        const adminCode = document.getElementById('adminCode').value;
        const inviteCode = document.getElementById('inviteCode').value;

        // Verificar si el usuario ya existe
        if (this.storage.findUser(email)) {
            alert('Este email ya está registrado');
            return;
        }

        // Verificar el código de administrador si es necesario
        if (role === 'administrador') {
            if (adminCode !== ADMIN_CODE) {
                alert('Código de administrador incorrecto');
                return;
            }
        } else {
            // Verificar código de invitación para trabajadores
            if (!inviteCode) {
                alert('Se requiere un código de invitación para registrarse como trabajador');
                return;
            }
            
            // Buscar el administrador que corresponde al código de invitación
            const users = this.storage.getUsers();
            const admin = users.find(user => 
                user.role === 'administrador' && 
                user.inviteCode === inviteCode
            );
            
            if (!admin) {
                alert('Código de invitación inválido');
                return;
            }
        }

        // Crear nuevo usuario
        const newUser = {
            name,
            email,
            password,
            role,
            createdAt: new Date().toISOString()
        };

        // Si es administrador, generar código de invitación único
        if (role === 'administrador') {
            // Generar un código único basado en el email y un timestamp
            const timestamp = Date.now().toString(36);
            const emailHash = email.split('@')[0].substring(0, 3);
            newUser.inviteCode = (emailHash + timestamp).toUpperCase();
            
            alert(`Tu código de invitación es: ${newUser.inviteCode}\nGuarda este código y compártelo con tus trabajadores para que puedan registrarse.`);
        } else {
            // Si es trabajador, guardar referencia al administrador
            const users = this.storage.getUsers();
            const admin = users.find(user => user.inviteCode === inviteCode);
            newUser.adminEmail = admin.email;
        }

        // Guardar usuario
        this.storage.saveUser(newUser);
        alert('Registro exitoso. Por favor, inicia sesión.');
        
        // Limpiar formulario y cambiar a tab de login
        document.getElementById('registerForm').reset();
        showTab('login');
    }
}

// Función para cambiar entre tabs
function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabName + 'Form').classList.add('active');
    document.querySelector(`[onclick="showTab('${tabName}')"]`).classList.add('active');
}

// Inicializar el gestor de usuarios
const userManager = new UserManager();

// Verificar si hay una sesión activa
function checkSession() {
    const currentUser = sessionStorage.getItem('currentUser');
    if (currentUser && window.location.pathname.includes('login.html')) {
        window.location.href = 'index.html';
    }
}

// Verificar sesión al cargar la página
checkSession();