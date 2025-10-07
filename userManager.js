class UserStorage {
    constructor() {
        this.storageKey = 'users';
    }

    getUsers() {
        const users = localStorage.getItem(this.storageKey);
        return users ? JSON.parse(users) : [];
    }

    findUser(email) {
        const users = this.getUsers();
        return users.find(user => user.email === email);
    }

    saveUser(user) {
        const users = this.getUsers();
        const index = users.findIndex(u => u.email === user.email);
        if (index !== -1) {
            users[index] = {...users[index], ...user};
        } else {
            // Agregar campos adicionales para nuevos usuarios
            users.push({
                ...user,
                description: user.description || '',
                profilePicture: user.profilePicture || './assets/default-profile.png',
                lastActive: new Date().toISOString()
            });
        }
        localStorage.setItem(this.storageKey, JSON.stringify(users));
    }

    getUserInfo(email) {
        const user = this.findUser(email);
        if (user) {
            // Devolver solo la información pública
            return {
                name: user.name,
                email: user.email,
                role: user.role,
                description: user.description || '',
                profilePicture: user.profilePicture || './assets/default-profile.png',
                lastActive: user.lastActive
            };
        }
        return null;
    }
}

class InviteCodeManager {
    constructor() {
        this.userStorage = new UserStorage();
    }

    generateCode(adminEmail) {
        const timestamp = Date.now().toString(36);
        const emailHash = adminEmail.split('@')[0].substring(0, 3);
        return (emailHash + timestamp).toUpperCase();
    }

    setupAdminCode(adminUser) {
        if (!adminUser.inviteCode) {
            adminUser.inviteCode = this.generateCode(adminUser.email);
            this.userStorage.saveUser(adminUser);
            // Actualizar la sesión
            sessionStorage.setItem('currentUser', JSON.stringify(adminUser));
        }
        return adminUser.inviteCode;
    }

    getAdminCode(adminUser) {
        // Verificar si el código ya existe
        if (adminUser.inviteCode) {
            return adminUser.inviteCode;
        }

        // Buscar en el almacenamiento
        const storedUser = this.userStorage.findUser(adminUser.email);
        if (storedUser && storedUser.inviteCode) {
            adminUser.inviteCode = storedUser.inviteCode;
            sessionStorage.setItem('currentUser', JSON.stringify(adminUser));
            return adminUser.inviteCode;
        }

        // Generar nuevo código
        return this.setupAdminCode(adminUser);
    }
}

// Función para mostrar el código de invitación
function showInviteCode() {
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
    if (currentUser && currentUser.role === 'administrador') {
        const inviteManager = new InviteCodeManager();
        const code = inviteManager.getAdminCode(currentUser);
        alert(`Tu código de invitación es: ${code}\nComparte este código con tus trabajadores para que puedan registrarse.`);
    }
}

// Agregar botón de código de invitación si es administrador
function setupAdminFeatures() {
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
    if (currentUser && currentUser.role === 'administrador') {
        const userInfo = document.querySelector('.user-info');
        if (userInfo) {
            const viewCodeButton = document.createElement('button');
            viewCodeButton.className = 'btn-secondary';
            viewCodeButton.innerHTML = '<i class="fas fa-key"></i> Ver Código';
            viewCodeButton.onclick = showInviteCode;
            
            // Insertar antes del botón de chat
            const chatButton = userInfo.querySelector('button');
            if (chatButton) {
                userInfo.insertBefore(viewCodeButton, chatButton);
            }
        }
    }
}

// Ejecutar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', setupAdminFeatures);
