// Clase para manejar el almacenamiento de mensajes
class ChatStorage {
    constructor() {
        this.messagesKey = 'chat_messages';
        this.usersKey = 'users';
    }

    getMessages(conversationId) {
        const allMessages = localStorage.getItem(this.messagesKey);
        const messages = allMessages ? JSON.parse(allMessages) : {};
        return messages[conversationId] || [];
    }

    saveMessage(conversationId, message) {
        const allMessages = localStorage.getItem(this.messagesKey);
        const messages = allMessages ? JSON.parse(allMessages) : {};
        
        if (!messages[conversationId]) {
            messages[conversationId] = [];
        }
        
        messages[conversationId].push(message);
        localStorage.setItem(this.messagesKey, JSON.stringify(messages));
    }

    getUsers() {
        const users = localStorage.getItem(this.usersKey);
        return users ? JSON.parse(users) : [];
    }
}

// Clase principal para la gestión del chat
class ChatManager {
    constructor() {
        this.storage = new ChatStorage();
        this.currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
        this.selectedUser = null;
        this.users = [];
        this.setupEventListeners();
        this.loadUsers();
        this.startPresenceSimulation();
    }

    setupEventListeners() {
        // Búsqueda de usuarios
        document.getElementById('searchUser').addEventListener('input', (e) => {
            this.filterUsers(e.target.value);
        });

        // Envío de mensajes
        document.getElementById('messageInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        document.getElementById('sendMessage').addEventListener('click', () => {
            this.sendMessage();
        });

        // Actualizar nombre de usuario
        document.querySelector('.user-name').textContent = this.currentUser.name;
    }

    loadUsers() {
        this.users = this.storage.getUsers()
            .filter(user => user.email !== this.currentUser.email); // Excluir usuario actual
        this.renderUsers();
    }

    filterUsers(searchTerm) {
        const filteredUsers = this.users.filter(user => 
            user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email.toLowerCase().includes(searchTerm.toLowerCase())
        );
        this.renderUsers(filteredUsers);
    }

    renderUsers(usersToRender = this.users) {
        const usersList = document.getElementById('usersList');
        usersList.innerHTML = '';

        usersToRender.forEach(user => {
            const userElement = document.createElement('div');
            userElement.className = `user-item ${this.selectedUser?.email === user.email ? 'active' : ''}`;
            userElement.innerHTML = `
                <div class="user-avatar">
                    <i class="fas fa-user"></i>
                </div>
                <div class="user-info">
                    <div class="user-name">${user.name}</div>
                    <div class="user-role">${user.role}</div>
                </div>
                <div class="user-status ${user.online ? 'online' : 'offline'}"></div>
            `;
            userElement.addEventListener('click', () => this.selectUser(user));
            usersList.appendChild(userElement);
        });
    }

    selectUser(user) {
        this.selectedUser = user;
        this.renderUsers();
        this.loadMessages();
        
        // Actualizar encabezado del chat
        document.getElementById('currentChatUser').textContent = user.name;
        document.getElementById('userStatus').textContent = user.online ? 'En línea' : 'Desconectado';
        
        // Habilitar entrada de mensajes
        document.getElementById('messageInput').disabled = false;
        document.getElementById('sendMessage').disabled = false;
    }

    loadMessages() {
        if (!this.selectedUser) return;

        const conversationId = this.getConversationId();
        const messages = this.storage.getMessages(conversationId);
        this.renderMessages(messages);
    }

    renderMessages(messages) {
        const messagesContainer = document.getElementById('chatMessages');
        messagesContainer.innerHTML = '';

        messages.forEach(message => {
            const messageElement = document.createElement('div');
            messageElement.className = `message ${message.sender === this.currentUser.email ? 'sent' : 'received'}`;
            messageElement.innerHTML = `
                <div class="message-content">${message.content}</div>
                <span class="time">${new Date(message.timestamp).toLocaleTimeString()}</span>
            `;
            messagesContainer.appendChild(messageElement);
        });

        // Scroll al último mensaje
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    sendMessage() {
        const input = document.getElementById('messageInput');
        const content = input.value.trim();

        if (!content || !this.selectedUser) return;

        const message = {
            sender: this.currentUser.email,
            receiver: this.selectedUser.email,
            content,
            timestamp: new Date().toISOString()
        };

        const conversationId = this.getConversationId();
        this.storage.saveMessage(conversationId, message);
        this.loadMessages();

        // Limpiar input
        input.value = '';
    }

    getConversationId() {
        const emails = [this.currentUser.email, this.selectedUser.email].sort();
        return emails.join('_');
    }

    startPresenceSimulation() {
        // Simular estados en línea/desconectado
        setInterval(() => {
            this.users = this.users.map(user => ({
                ...user,
                online: Math.random() > 0.3 // 70% de probabilidad de estar en línea
            }));
            this.renderUsers();
            
            if (this.selectedUser) {
                this.selectedUser.online = this.users.find(u => u.email === this.selectedUser.email)?.online;
                document.getElementById('userStatus').textContent = 
                    this.selectedUser.online ? 'En línea' : 'Desconectado';
            }
        }, 30000); // Actualizar cada 30 segundos
    }
}

// Verificar si hay una sesión activa
function checkSession() {
    const currentUser = sessionStorage.getItem('currentUser');
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }
    return JSON.parse(currentUser);
}

// Función para cerrar sesión
function logout() {
    sessionStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

// Inicializar el chat si hay una sesión activa
const currentUser = checkSession();
if (currentUser) {
    const chatManager = new ChatManager();
}