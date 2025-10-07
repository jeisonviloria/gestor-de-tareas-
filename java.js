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

// Verificar sesión al cargar la página
const currentUser = checkSession();

// Mostrar información del usuario
if (currentUser && currentUser.name) {
    document.querySelector('.user-name').textContent = currentUser.name;
}

// Agregar botón de cerrar sesión
const logoutButton = document.createElement('button');
logoutButton.className = 'btn-secondary';
logoutButton.innerHTML = '<i class="fas fa-sign-out-alt"></i> Cerrar sesión';
logoutButton.onclick = logout;
document.querySelector('.user-info').appendChild(logoutButton);

// Clase para manejar el almacenamiento local
class StorageManager {
    constructor(key) {
        this.key = key;
    }

    getData() {
        const data = localStorage.getItem(this.key);
        return data ? JSON.parse(data) : [];
    }

    saveData(data) {
        localStorage.setItem(this.key, JSON.stringify(data));
    }
}

// Clase principal para la gestión de tareas
class TaskManager {
    constructor() {
        this.storage = new StorageManager('tasks');
        this.tasks = this.storage.getData();
        this.currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
        this.userStorage = new UserStorage();
        
        // Configurar todo en el orden correcto
        this.setupUserPermissions();
        this.setupEventListeners();
        this.checkDeadlines();
        this.setupDeadlineChecker();
        this.renderTasks();
    }

    getUserProfilePicture(email) {
        const userInfo = this.userStorage.getUserInfo(email);
        return userInfo ? userInfo.profilePicture : './assets/default-profile.png';
    }

    handleTaskSubmit() {
        try {
            const fecha = document.getElementById('fechaLimite').value;
            const hora = document.getElementById('horaLimite').value || '23:59';
            const fechaHoraLimite = new Date(`${fecha}T${hora}`);

            if (isNaN(fechaHoraLimite.getTime())) {
                throw new Error('Fecha u hora inválida');
            }

            const formData = {
                id: Date.now(),
                titulo: document.getElementById('titulo').value,
                descripcion: document.getElementById('descripcion').value,
                categoria: document.getElementById('categoria').value,
                responsable: document.getElementById('responsable').value,
                fechaLimite: fechaHoraLimite.toISOString(),
                prioridad: document.getElementById('prioridad').value,
                estado: 'pendiente',
                fechaCreacion: new Date().toISOString()
            };

            // Validar que todos los campos requeridos tengan valor
            if (!formData.titulo || !formData.descripcion || !formData.responsable) {
                throw new Error('Por favor complete todos los campos requeridos');
            }

            this.tasks.push(formData);
            this.storage.saveData(this.tasks);
            this.renderTasks();

            const modal = document.getElementById('modalTarea');
            modal.style.display = 'none';
            modal.classList.remove('active');
            document.getElementById('formTarea').reset();
        } catch (error) {
            alert(error.message || 'Error al crear la tarea');
        }
    }

    filterTasks() {
        const searchTerm = document.getElementById('buscarTarea').value.toLowerCase();
        const categoria = document.getElementById('filtroCategoria').value;
        const prioridad = document.getElementById('filtroPrioridad').value;
        const estado = document.getElementById('filtroEstado').value;

        const filteredTasks = this.tasks.filter(task => {
            const matchesSearch = task.titulo.toLowerCase().includes(searchTerm) ||
                                task.descripcion.toLowerCase().includes(searchTerm) ||
                                task.responsable.toLowerCase().includes(searchTerm);
            const matchesCategoria = !categoria || task.categoria === categoria;
            const matchesPrioridad = !prioridad || task.prioridad === prioridad;
            const matchesEstado = !estado || task.estado === estado;

            return matchesSearch && matchesCategoria && matchesPrioridad && matchesEstado;
        });

        this.renderTaskList(filteredTasks);
    }

    renderTaskList(tasks) {
        const container = document.getElementById('listaTareas');
        if (!container) return;
        
        container.innerHTML = '';
        const isAdmin = this.currentUser.role === 'administrador';

        tasks.forEach(task => {
            const taskElement = document.createElement('div');
            taskElement.className = 'task-card';
            
            // Botones de acción basados en el rol
            let actionButtons = `
                <select onchange="taskManager.updateTaskStatus(${task.id}, this.value)">
                    <option value="pendiente" ${task.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                    <option value="en-progreso" ${task.estado === 'en-progreso' ? 'selected' : ''}>En Progreso</option>
                    <option value="completada" ${task.estado === 'completada' ? 'selected' : ''}>Completada</option>
                </select>
            `;

            if (isAdmin) {
                actionButtons += `
                    <button class="btn-secondary" onclick="taskManager.editTask(${task.id})">
                        <i class="fas fa-edit"></i> Editar
                    </button>
                    <button class="btn-secondary" onclick="taskManager.deleteTask(${task.id})">
                        <i class="fas fa-trash"></i> Eliminar
                    </button>
                `;
            }

            const deadlineStatus = this.getDeadlineStatus(task.fechaLimite);
            if (deadlineStatus && task.estado !== 'completada') {
                taskElement.classList.add(deadlineStatus.status);
            }

            taskElement.innerHTML = `
                <div class="task-header">
                    <span class="task-title">${task.titulo}</span>
                    <span class="task-priority priority-${task.prioridad}">${task.prioridad}</span>
                </div>
                <div class="task-info">
                    <div><strong>Categoría:</strong> ${task.categoria}</div>
                    <div class="task-user-info" onclick="taskManager.showUserProfile('${task.responsableEmail}')">
                        <img src="${this.getUserProfilePicture(task.responsableEmail)}" alt="Foto de ${task.responsable}">
                        <div>
                            <strong>Responsable:</strong> ${task.responsable}
                        </div>
                    </div>
                    <div><strong>Fecha Límite:</strong> ${this.formatDeadline(task.fechaLimite)}</div>
                    <div><strong>Estado:</strong> ${task.estado}</div>
                </div>
                <p>${task.descripcion}</p>
                <div class="task-actions">
                    ${actionButtons}
                </div>
            `;
            container.appendChild(taskElement);
        });
    }

    renderTasks() {
        this.renderTaskList(this.tasks);
    }

    generateInviteCode() {
        if (this.currentUser.role !== 'administrador') {
            alert('Solo los administradores pueden generar códigos de invitación');
            return;
        }

        const timestamp = Date.now().toString(36);
        const emailHash = this.currentUser.email.split('@')[0].substring(0, 3);
        const newCode = (emailHash + timestamp).toUpperCase();
        
        const storage = new UserStorage();
        let storedUser = storage.findUser(this.currentUser.email);
        
        if (storedUser) {
            storedUser.inviteCode = newCode;
            storage.saveUser(storedUser);
        } else {
            storage.saveUser({
                ...this.currentUser,
                inviteCode: newCode
            });
        }
        
        this.currentUser.inviteCode = newCode;
        sessionStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        
        alert(`Nuevo código de invitación generado: ${newCode}\nComparte este código con el trabajador que deseas que se registre.`);
    }

    setupUserPermissions() {
        const newTaskButton = document.getElementById('nuevaTarea');
        
        // Solo ocultar el botón de nueva tarea si no es administrador
        if (!this.currentUser || this.currentUser.role !== 'administrador') {
            if (newTaskButton) {
                newTaskButton.style.display = 'none';
            }
        }
    }

    showInviteCode() {
        const storage = new UserStorage();
        let user = this.currentUser;
        let storedUser = storage.findUser(user.email);
        
        if (!user.inviteCode) {
            if (storedUser && storedUser.inviteCode) {
                user.inviteCode = storedUser.inviteCode;
            } else {
                // Generar nuevo código
                const timestamp = Date.now().toString(36);
                const emailHash = user.email.split('@')[0].substring(0, 3);
                user.inviteCode = (emailHash + timestamp).toUpperCase();
                
                // Guardar el código
                storedUser = storedUser ? {...storedUser, inviteCode: user.inviteCode} : {
                    ...user,
                    inviteCode: user.inviteCode
                };
                storage.saveUser(storedUser);
            }
            // Actualizar la sesión
            sessionStorage.setItem('currentUser', JSON.stringify(user));
        }
        
        alert(`Tu código de invitación es: ${user.inviteCode}\nComparte este código con tus trabajadores para que puedan registrarse.`);
    }

    setupDeadlineChecker() {
        // Verificar fechas límite cada minuto
        setInterval(() => this.checkDeadlines(), 60000);
    }

    checkDeadlines() {
        const now = new Date();
        this.tasks.forEach(task => {
            if (task.estado !== 'completada') {
                const deadline = new Date(task.fechaLimite);
                const daysUntilDeadline = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
                
                const timeRemaining = this.getTimeRemaining(task.fechaLimite);
                if (daysUntilDeadline <= 0) {
                    this.showNotification('¡Tarea vencida!', `La tarea "${task.titulo}" ha vencido.`, 'expired');
                } else if (daysUntilDeadline <= 2) {
                    this.showNotification(
                        '¡Fecha límite próxima!', 
                        `La tarea "${task.titulo}" vence en ${timeRemaining}. Fecha límite: ${this.formatDeadline(task.fechaLimite)}`, 
                        'warning'
                    );
                }
            }
        });
        this.renderTasks(); // Actualizar visualización de tareas
    }

    showNotification(title, message, type) {
        if (!("Notification" in window)) {
            alert(message);
            return;
        }

        if (Notification.permission === "granted") {
            new Notification(title, {
                body: message,
                icon: type === 'expired' ? '🚨' : '⚠️'
            });
        } else if (Notification.permission !== "denied") {
            Notification.requestPermission().then(permission => {
                if (permission === "granted") {
                    this.showNotification(title, message, type);
                }
            });
        }
    }

    formatDeadline(deadline) {
        const fecha = new Date(deadline);
        return `${fecha.toLocaleDateString()} ${fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }

    getTimeRemaining(deadline) {
        const now = new Date();
        const deadlineDate = new Date(deadline);
        const diff = deadlineDate - now;

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

        if (days > 0) {
            return `${days} día(s) ${hours}h`;
        } else if (hours > 0) {
            return `${hours}h ${minutes}min`;
        } else if (minutes > 0) {
            return `${minutes} minutos`;
        } else {
            return "Vencida";
        }
    }

    getDeadlineStatus(deadline) {
        const now = new Date();
        const deadlineDate = new Date(deadline);
        const hoursUntilDeadline = (deadlineDate - now) / (1000 * 60 * 60);
        const daysUntilDeadline = hoursUntilDeadline / 24;

        if (daysUntilDeadline <= 0) {
            return {
                status: 'expired',
                message: 'Vencida'
            };
        } else if (daysUntilDeadline <= 2) {
            return {
                status: 'expires-soon',
                message: `Vence en ${daysUntilDeadline} día(s)`
            };
        }
        return null;
    }

    setupEventListeners() {
        var modal = document.getElementById('modalTarea');
        var form = document.getElementById('formTarea');
        var nuevaTareaBtn = document.getElementById('nuevaTarea');
        
        console.log('Inicializando eventos...');

        // Ocultar modal al inicio
        if (modal) {
            modal.style.display = 'none';
        }

        // Evento de nueva tarea
        if (nuevaTareaBtn) {
            nuevaTareaBtn.onclick = (e) => {
                e.preventDefault();
                console.log('Click en nueva tarea');
                if (modal) {
                    modal.style.display = 'flex';
                    modal.classList.add('active');
                    if (form) form.reset();
                }
            };
        }

        // Evento de cancelar
        var cancelarBtn = document.getElementById('cancelarTarea');
        if (cancelarBtn) {
            cancelarBtn.onclick = (e) => {
                e.preventDefault();
                if (modal) {
                    modal.style.display = 'none';
                    modal.classList.remove('active');
                    if (form) form.reset();
                }
            };
        }

        // Evento de submit del formulario
        if (form) {
            form.onsubmit = (e) => {
                e.preventDefault();
                this.handleTaskSubmit();
            };
        }

        // Cerrar modal al hacer clic fuera
        if (modal) {
            window.onclick = (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                    modal.classList.remove('active');
                    if (form) form.reset();
                }
            };
        }

        // Configurar filtros
        var buscarInput = document.getElementById('buscarTarea');
        var filtroCategoria = document.getElementById('filtroCategoria');
        var filtroPrioridad = document.getElementById('filtroPrioridad');
        var filtroEstado = document.getElementById('filtroEstado');

        if (buscarInput) {
            buscarInput.onkeyup = () => this.filterTasks();
        }
        
        if (filtroCategoria) {
            filtroCategoria.onchange = () => this.filterTasks();
        }
        
        if (filtroPrioridad) {
            filtroPrioridad.onchange = () => this.filterTasks();
        }
        
        if (filtroEstado) {
            filtroEstado.onchange = () => this.filterTasks();
        }
    }
    
    showProfileModal() {
        const modal = document.getElementById('profileModal');
        const modalUserName = document.getElementById('modalUserName');
        const modalUserEmail = document.getElementById('modalUserEmail');
        const modalUserRole = document.getElementById('modalUserRole');
        const modalProfilePic = document.getElementById('modalProfilePic');

        if (this.currentUser) {
            modalUserName.textContent = this.currentUser.name;
            modalUserEmail.textContent = this.currentUser.email;
            modalUserRole.textContent = `Rol: ${this.currentUser.role}`;
            
            if (this.currentUser.profilePicture) {
                modalProfilePic.src = this.currentUser.profilePicture;
            }
        }

        modal.style.display = 'flex';
        modal.classList.add('active');

        // Configurar el evento para actualizar la foto
        const fileInput = document.getElementById('updateProfilePicture');
        fileInput.onchange = (e) => this.handleProfilePictureUpdate(e);
    }

    closeProfileModal() {
        const modal = document.getElementById('profileModal');
        modal.style.display = 'none';
        modal.classList.remove('active');
    }

    handleProfilePictureUpdate(event) {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const imageData = e.target.result;
                
                // Actualizar la vista previa
                document.getElementById('modalProfilePic').src = imageData;
                document.getElementById('userProfilePic').src = imageData;
                
                // Actualizar en el almacenamiento
                this.currentUser.profilePicture = imageData;
                sessionStorage.setItem('currentUser', JSON.stringify(this.currentUser));
                
                // Actualizar en el almacenamiento local
                const storage = new UserStorage();
                let storedUser = storage.findUser(this.currentUser.email);
                if (storedUser) {
                    storedUser.profilePicture = imageData;
                    storage.saveUser(storedUser);
                }
            };
            reader.readAsDataURL(file);
        }
    }

    showUserProfile(email) {
        const storage = new UserStorage();
        const userInfo = storage.getUserInfo(email);
        
        if (!userInfo) return;

        const isOwnProfile = this.currentUser.email === email;
        const modal = document.getElementById('profileModal');
        const modalUserName = document.getElementById('modalUserName');
        const modalUserEmail = document.getElementById('modalUserEmail');
        const modalUserRole = document.getElementById('modalUserRole');
        const modalProfilePic = document.getElementById('modalProfilePic');
        const descriptionDisplay = document.getElementById('descriptionDisplay');
        const lastActiveTime = document.getElementById('lastActiveTime');
        const pictureControls = document.getElementById('profilePictureControls');
        const editDescriptionBtn = document.getElementById('editDescriptionBtn');
        const saveDescriptionBtn = document.getElementById('saveDescriptionBtn');
        const descriptionEditor = document.getElementById('descriptionEditor');

        // Mostrar información básica
        modalUserName.textContent = userInfo.name;
        modalUserEmail.textContent = userInfo.email;
        modalUserRole.textContent = `Rol: ${userInfo.role}`;
        modalProfilePic.src = userInfo.profilePicture;
        descriptionDisplay.textContent = userInfo.description || 'Sin descripción';
        
        // Mostrar última actividad
        if (userInfo.lastActive) {
            const lastActive = new Date(userInfo.lastActive);
            lastActiveTime.textContent = `Última actividad: ${lastActive.toLocaleDateString()} ${lastActive.toLocaleTimeString()}`;
        }

        // Controles de edición solo para el propio perfil
        if (isOwnProfile) {
            pictureControls.style.display = 'flex';
            editDescriptionBtn.style.display = 'block';
            
            // Configurar editor de descripción
            editDescriptionBtn.onclick = () => {
                descriptionDisplay.style.display = 'none';
                descriptionEditor.style.display = 'block';
                descriptionEditor.value = userInfo.description || '';
                editDescriptionBtn.style.display = 'none';
                saveDescriptionBtn.style.display = 'block';
            };

            saveDescriptionBtn.onclick = () => {
                const newDescription = descriptionEditor.value.trim();
                this.updateUserDescription(newDescription);
                descriptionDisplay.textContent = newDescription || 'Sin descripción';
                descriptionDisplay.style.display = 'block';
                descriptionEditor.style.display = 'none';
                editDescriptionBtn.style.display = 'block';
                saveDescriptionBtn.style.display = 'none';
            };
        } else {
            pictureControls.style.display = 'none';
            editDescriptionBtn.style.display = 'none';
            saveDescriptionBtn.style.display = 'none';
            descriptionEditor.style.display = 'none';
        }

        modal.style.display = 'flex';
        modal.classList.add('active');
    }

    updateUserDescription(description) {
        const storage = new UserStorage();
        const user = storage.findUser(this.currentUser.email);
        
        if (user) {
            user.description = description;
            storage.saveUser(user);
            this.currentUser.description = description;
            sessionStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        }
    }

    updateLastActive() {
        const storage = new UserStorage();
        const user = storage.findUser(this.currentUser.email);
        
        if (user) {
            user.lastActive = new Date().toISOString();
            storage.saveUser(user);
        }
    }
}
