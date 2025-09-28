document.addEventListener('DOMContentLoaded', () => {
    const currentUser = sessionStorage.getItem('currentUser');
    const userListContainer = document.getElementById('user-list');
    const logoutButton = document.getElementById('logoutButton');
    const searchUserInput = document.getElementById('search-user-input');
    const paginationControlsContainer = document.getElementById('pagination-controls');
    const sortByNameButton = document.getElementById('sort-by-name');
    const sortByStatusButton = document.getElementById('sort-by-status');
    const exportUsersPdfButton = document.getElementById('export-users-pdf');

    // Estado para la paginación
    let currentPage = 1;
    const usersPerPage = 5;

    // Estado para la ordenación
    let sortState = {
        by: 'username', // 'username' o 'status'
        order: 'asc' // 'asc' o 'desc'
    };

    // 1. Proteger la página: solo el admin puede entrar
    if (currentUser !== 'admin') {
        // Usamos un pequeño truco: guardamos el mensaje en sessionStorage para mostrarlo en la página de inicio.
        sessionStorage.setItem('auth_error', 'Acceso denegado. Debes ser administrador.');
        // No se puede usar showToast aquí porque la página redirige inmediatamente.
        // La lógica en auth.js se encargará de mostrar el mensaje.
        window.location.href = 'index.html'; 
        return;
    }

    // 2. Función para renderizar la lista de usuarios
    function renderUsers(searchTerm = '', page = 1) {
        const users = JSON.parse(localStorage.getItem('app_users')) || [];
        userListContainer.innerHTML = '';

        // Filtrar para no mostrar al propio admin en la lista
        let otherUsers = users.filter(user => user.username !== 'admin');

        // Filtrar por término de búsqueda si existe
        if (searchTerm) {
            const lowerCaseSearchTerm = searchTerm.toLowerCase();
            otherUsers = otherUsers.filter(user => user.username.toLowerCase().includes(lowerCaseSearchTerm));
        }

        // Ordenar la lista de usuarios
        otherUsers.sort((a, b) => {
            if (sortState.by === 'username') {
                return sortState.order === 'asc'
                    ? a.username.localeCompare(b.username)
                    : b.username.localeCompare(a.username);
            } else { // 'status'
                const statusA = a.disabled === true; // true si está deshabilitado
                const statusB = b.disabled === true;
                if (statusA === statusB) return a.username.localeCompare(b.username); // Orden secundario por nombre

                // asc: habilitados (false) primero. desc: deshabilitados (true) primero.
                return sortState.order === 'asc' ? (statusA - statusB) : (statusB - statusA);
            }
        });

        // Calcular el total de usuarios antes de paginar para los controles
        const totalUsers = otherUsers.length;

        // Paginación
        const startIndex = (page - 1) * usersPerPage;
        const endIndex = startIndex + usersPerPage;
        const paginatedUsers = otherUsers.slice(startIndex, endIndex);

        if (otherUsers.length === 0) {
            if (searchTerm) {
                userListContainer.innerHTML = `<p class="text-center text-gray-500 py-8 italic">No se encontraron usuarios para "${searchTerm}".</p>`;
            } else {
                userListContainer.innerHTML = '<p class="text-center text-gray-500 py-8 italic">No hay otros usuarios registrados.</p>';
            }
            renderPaginationControls(0, 1); // Limpiar controles si no hay usuarios
            return;
        }
        paginatedUsers.forEach(user => {
            const userElement = document.createElement('div');
            const isDisabled = user.disabled === true;
            userElement.className = `flex justify-between items-center p-4 bg-gray-50 rounded-md transition-opacity ${isDisabled ? 'opacity-50' : ''}`;
            
            const toggleStatusText = isDisabled ? 'Habilitar' : 'Inhabilitar';
            const toggleStatusColor = isDisabled ? 'bg-green-500 hover:bg-green-600' : 'bg-yellow-500 hover:bg-yellow-600';

            userElement.innerHTML = `
                <div>
                    <span class="font-medium text-gray-800">${user.username}</span>
                    ${isDisabled ? '<span class="ml-2 text-xs font-bold text-red-600 bg-red-100 px-2 py-1 rounded-full">INHABILITADO</span>' : ''}
                </div>
                <div class="flex space-x-2">
                    <button data-username="${user.username}" class="js-edit-user px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors text-sm">Editar</button>
                    <button data-username="${user.username}" class="js-toggle-status-user px-3 py-1 ${toggleStatusColor} text-white rounded transition-colors text-sm">${toggleStatusText}</button>
                    <button data-username="${user.username}" class="js-delete-user px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors text-sm">Eliminar</button>
                </div>
            `;
            userListContainer.appendChild(userElement);
        });

        renderPaginationControls(totalUsers, page);
        updateSortButtonsUI();
    }

    function renderPaginationControls(totalUsers, page) {
        paginationControlsContainer.innerHTML = '';
        const totalPages = Math.ceil(totalUsers / usersPerPage);

        if (totalPages <= 1) return;

        // Botón "Anterior"
        const prevButton = document.createElement('button');
        prevButton.textContent = 'Anterior';
        prevButton.disabled = page === 1;
        prevButton.className = 'px-3 py-1 text-sm border rounded-md disabled:opacity-50 disabled:cursor-not-allowed';
        prevButton.onclick = () => {
            currentPage--;
            renderUsers(searchUserInput.value, currentPage);
        };
        paginationControlsContainer.appendChild(prevButton);

        // Indicador de página
        const pageIndicator = document.createElement('span');
        pageIndicator.textContent = `Página ${page} de ${totalPages}`;
        pageIndicator.className = 'px-3 py-1 text-sm text-gray-700 dark:text-gray-300';
        paginationControlsContainer.appendChild(pageIndicator);

        // Botón "Siguiente"
        const nextButton = document.createElement('button');
        nextButton.textContent = 'Siguiente';
        nextButton.disabled = page === totalPages;
        nextButton.className = 'px-3 py-1 text-sm border rounded-md disabled:opacity-50 disabled:cursor-not-allowed';
        nextButton.onclick = () => {
            currentPage++;
            renderUsers(searchUserInput.value, currentPage);
        };
        paginationControlsContainer.appendChild(nextButton);
    }

    function handleSort(newSortBy) {
        if (sortState.by === newSortBy) {
            sortState.order = sortState.order === 'asc' ? 'desc' : 'asc';
        } else {
            sortState.by = newSortBy;
            sortState.order = 'asc'; // Por defecto, ascendente para un nuevo criterio
        }
        renderUsers(searchUserInput.value, currentPage);
    }

    function updateSortButtonsUI() {
        const arrow = sortState.order === 'asc' ? '↑' : '↓';

        // Limpiar botones
        sortByNameButton.innerHTML = `Nombre`;
        sortByStatusButton.innerHTML = `Estado`;
        sortByNameButton.classList.remove('bg-blue-100', 'text-blue-700');
        sortByStatusButton.classList.remove('bg-blue-100', 'text-blue-700');
        sortByNameButton.removeAttribute('aria-sort');
        sortByStatusButton.removeAttribute('aria-sort');

        // Aplicar estilos al botón activo
        const activeButton = sortState.by === 'username' ? sortByNameButton : sortByStatusButton;
        const sortOrder = sortState.order === 'asc' ? 'ascending' : 'descending';

        activeButton.innerHTML = `${sortState.by === 'username' ? 'Nombre' : 'Estado'} <span class="text-xs" aria-hidden="true">${arrow}</span>`;
        activeButton.classList.add('bg-blue-100', 'text-blue-700');
        activeButton.setAttribute('aria-sort', sortOrder);
    }

    // 3. Funciones de gestión de usuarios
    function deleteUser(username) {
        const message = `¿Estás seguro de que quieres eliminar al usuario "${username}"? Esta acción es irreversible y borrará todos sus datos.`;
        
        showConfirmModal(message, () => {
            // Eliminar al usuario de la lista de usuarios
            let users = JSON.parse(localStorage.getItem('app_users')) || [];
            users = users.filter(user => user.username !== username);
            localStorage.setItem('app_users', JSON.stringify(users));
    
            // Eliminar todos los datos asociados a ese usuario
            localStorage.removeItem(`gastos_${username}`);
            localStorage.removeItem(`cuentas_${username}`);
            localStorage.removeItem(`monthlyBudget_${username}`);
            localStorage.removeItem(`lastRecurrentCheck_${username}`);
    
            showToast(`Usuario "${username}" y todos sus datos han sido eliminados.`, 'success');
            renderUsers(searchUserInput.value, currentPage); // Volver a renderizar la lista respetando el filtro
        }, { title: 'Eliminar Usuario', confirmText: 'Sí, eliminar' });
    }

    function toggleUserStatus(username) {
        let users = JSON.parse(localStorage.getItem('app_users')) || [];
        const userIndex = users.findIndex(u => u.username === username);

        if (userIndex > -1) {
            const user = users[userIndex];
            const isDisabling = !user.disabled; // La acción que se va a realizar
            user.disabled = isDisabling;
            
            localStorage.setItem('app_users', JSON.stringify(users));
            showToast(`Usuario "${username}" ha sido ${isDisabling ? 'inhabilitado' : 'habilitado'}.`, 'info');
            renderUsers(searchUserInput.value, currentPage);
        }
    }

    function openEditUserModal(username) {
        let users = JSON.parse(localStorage.getItem('app_users')) || [];
        const userToEdit = users.find(u => u.username === username);
        if (!userToEdit) return;

        // Crear el contenido del modal (el formulario)
        const formContent = document.createElement('form');
        formContent.id = 'editUserForm';
        formContent.className = 'space-y-4';
        formContent.innerHTML = `
            <input type="hidden" id="originalUsername" value="${username}">
            <div>
                <label for="editUsername" class="block text-sm font-medium text-gray-700 dark:text-gray-300">Nombre de usuario</label>
                <input type="text" id="editUsername" value="${username}" required class="mt-1 block w-full p-2 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600">
                <p id="editUsernameError" class="text-red-500 text-sm mt-1 hidden"></p>
            </div>
            <div>
                <label for="editPassword" class="block text-sm font-medium text-gray-700 dark:text-gray-300">Nueva contraseña</label>
                <input type="password" id="editPassword" placeholder="Dejar en blanco para no cambiar" class="mt-1 block w-full p-2 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600">
            </div>
        `;

        // Crear los botones del pie de página
        const footerContent = document.createElement('div');
        footerContent.className = 'w-full flex justify-end space-x-3';
        footerContent.innerHTML = `
            <button type="button" id="cancelEditBtn" class="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Cancelar</button>
            <button type="submit" form="editUserForm" class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Guardar Cambios</button>
        `;

        const closeModal = showContentModal({
            title: `Editar Usuario: ${username}`,
            contentElement: formContent,
            footerContent: footerContent,
        });

        footerContent.querySelector('#cancelEditBtn').onclick = closeModal;

        formContent.onsubmit = (e) => {
            e.preventDefault();
            const originalUsername = formContent.querySelector('#originalUsername').value;
            const newUsername = formContent.querySelector('#editUsername').value.trim().toLowerCase();
            const newPassword = formContent.querySelector('#editPassword').value;
            const usernameErrorEl = formContent.querySelector('#editUsernameError');

            usernameErrorEl.classList.add('hidden');

            // Validar que el nuevo nombre de usuario no esté ya en uso por OTRO usuario
            if (newUsername !== originalUsername && users.some(u => u.username === newUsername)) {
                usernameErrorEl.textContent = 'Ese nombre de usuario ya está en uso.';
                usernameErrorEl.classList.remove('hidden');
                return;
            }

            // Actualizar datos
            const userIndex = users.findIndex(u => u.username === originalUsername);
            if (userIndex > -1) {
                users[userIndex].username = newUsername;
                if (newPassword) {
                    users[userIndex].password = newPassword; // En un sistema real, se hashearía
                }

                // Si el nombre de usuario cambió, necesitamos actualizar los datos en localStorage
                if (newUsername !== originalUsername) {
                    localStorage.setItem(`gastos_${newUsername}`, localStorage.getItem(`gastos_${originalUsername}`) || '[]');
                    localStorage.removeItem(`gastos_${originalUsername}`);
                }

                localStorage.setItem('app_users', JSON.stringify(users));
                showToast('Usuario actualizado con éxito.', 'success');
                renderUsers(searchUserInput.value, currentPage);
                closeModal();
            }
        };
    }

    function exportUsersToPDF() {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Obtener todos los usuarios, no solo los paginados
        const users = JSON.parse(localStorage.getItem('app_users')) || [];
        let usersToExport = users.filter(user => user.username !== 'admin');

        // Aplicar filtro de búsqueda actual
        const searchTerm = searchUserInput.value;
        if (searchTerm) {
            const lowerCaseSearchTerm = searchTerm.toLowerCase();
            usersToExport = usersToExport.filter(user => user.username.toLowerCase().includes(lowerCaseSearchTerm));
        }

        if (usersToExport.length === 0) {
            showToast('No hay usuarios para exportar con los filtros actuales.', 'info');
            return;
        }

        // Aplicar ordenación actual
        usersToExport.sort((a, b) => {
            if (sortState.by === 'username') {
                return sortState.order === 'asc' ? a.username.localeCompare(b.username) : b.username.localeCompare(a.username);
            } else { // 'status'
                const statusA = a.disabled === true;
                const statusB = b.disabled === true;
                if (statusA === statusB) return a.username.localeCompare(b.username);
                return sortState.order === 'asc' ? (statusA - statusB) : (statusB - statusA);
            }
        });

        // Título del documento
        doc.setFontSize(18);
        doc.text('Lista de Usuarios', 14, 22);
        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(`Generado el ${new Date().toLocaleDateString('es-ES')}`, 14, 29);

        // Preparar datos para la tabla
        const tableColumn = ["Nombre de Usuario", "Estado"];
        const tableRows = usersToExport.map(user => [
            user.username,
            user.disabled ? 'Inhabilitado' : 'Habilitado'
        ]);

        doc.autoTable({
            head: [tableColumn],
            body: tableRows,
            startY: 35,
        });

        doc.save('lista_de_usuarios.pdf');
    }

    // 4. Event listener para los botones de acción (usando delegación)
    searchUserInput.addEventListener('input', () => {
        currentPage = 1; // Resetear a la primera página al buscar
        renderUsers(searchUserInput.value, currentPage);
    });

    sortByNameButton.addEventListener('click', () => handleSort('username'));
    sortByStatusButton.addEventListener('click', () => handleSort('status'));

    exportUsersPdfButton.addEventListener('click', exportUsersToPDF);

    userListContainer.addEventListener('click', (e) => {
        const target = e.target.closest('button');
        if (!target) return;

        const username = target.dataset.username;
        if (target.classList.contains('js-delete-user')) {
            deleteUser(username);
        } else if (target.classList.contains('js-edit-user')) {
            openEditUserModal(username);
        } else if (target.classList.contains('js-toggle-status-user')) {
            toggleUserStatus(username);
        }
    });

    // 5. Lógica para cerrar sesión (sin cambios)
    logoutButton.addEventListener('click', () => {
        sessionStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    });

    // Carga inicial
    renderUsers('', currentPage);
});