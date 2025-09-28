// Esperar a que el DOM esté completamente cargado para ejecutar el script
document.addEventListener('DOMContentLoaded', () => {
    // Categorías disponibles
    const CATEGORIAS = ['Comida', 'Transporte', 'Vivienda', 'Entretenimiento', 'Salud', 'Otros'];
    const CUENTAS_PREDETERMINADAS = ['General', 'Efectivo', 'Tarjeta de Crédito'];

    
    // Elementos DOM
    const form = document.getElementById('gastoForm');
    const formErrorSummary = document.getElementById('form-error-summary');
    const openGastoFormBtn = document.getElementById('openGastoFormBtn');
    const currencyToggle = document.getElementById('currency-toggle');
    const montoLabel = document.getElementById('montoLabel');
    const montoInput = document.getElementById('monto');
    const fechaInput = document.getElementById('fecha');
    const categoriaSelect = document.getElementById('categoria');
    const descripcionInput = document.getElementById('descripcion');
    const isRecurrentCheckbox = document.getElementById('isRecurrent');
    const cuentaSelect = document.getElementById('cuenta');
    const gastosList = document.getElementById('gastosList');
    const totalSummary = document.getElementById('totalSummary');
    const filtroInput = document.getElementById('filtroBusqueda');
    const sortByDateButton = document.getElementById('sortByDate');
    const sortByAmountButton = document.getElementById('sortByAmount');
    const chartCanvas = document.getElementById('gastoChart');
    const summaryWeeklyBtn = document.getElementById('summaryWeekly');
    const summaryMonthlyBtn = document.getElementById('summaryMonthly');
    const summaryPeriodEl = document.getElementById('summaryPeriod');
    const summaryTotalEl = document.getElementById('summaryTotal');
    const budgetAmountInput = document.getElementById('budgetAmount');
    const saveBudgetButton = document.getElementById('saveBudgetButton');
    const budgetProgressContainer = document.getElementById('budgetProgressContainer');
    const budgetProgressBar = document.getElementById('budgetProgressBar');
    const budgetProgressText = document.getElementById('budgetProgressText');
    const chartRangeButtons = document.getElementById('chartRangeButtons');
    const distributionChartToggle = document.getElementById('distributionChartToggle');
    const distributionChartTitle = document.getElementById('distributionChartTitle');
    const categoryChartCanvas = document.getElementById('gastoChartCategorias');
    const newAccountNameInput = document.getElementById('newAccountName');
    const addAccountButton = document.getElementById('addAccountButton');
    const accountsListContainer = document.getElementById('accountsList'); // Contenedor para la lista de cuentas
    const recurrentFilterCheckbox = document.getElementById('recurrentFilter');
    const accountFilterSelect = document.getElementById('accountFilter');
    const currentUserDisplay = document.getElementById('currentUserDisplay');
    const logoutButton = document.getElementById('logoutButton');
    const exportPdfButton = document.getElementById('exportPdfButton');
    const deleteAllDataBtn = document.getElementById('deleteAllDataBtn');

    // Estado de la aplicación
    let gastoChart;
    let gastoChartCategorias;
    let sortState = {
        by: 'fecha', // 'fecha' o 'monto'
        order: 'desc' // 'asc' o 'desc'
    };
    let summaryView = 'mensual'; // 'semanal' o 'mensual'
    let cuentas = [];
    let monthlyBudget = 0;
    let chartDateRange = 30; // Rango de días para el gráfico: 7, 30, 90
    let distributionChartView = 'categoria'; // 'categoria' o 'cuenta'
    let cuentaFiltro = 'todas'; // Filtro de cuenta actual
    let recurrentesFiltro = false; // Filtro de gastos recurrentes
    let editingId = null; // ID del gasto que se está editando, o null si no hay ninguno
    let currentUser = null;
    let gastos = []; // Array local que se sincronizará con Firestore
    let closeFormModal = null; // Función para cerrar el modal del formulario

    // Obtener el usuario actual de la sesión
    const currentUserFromSession = sessionStorage.getItem('currentUser');
    if (!currentUserFromSession) return; // Detener si no hay usuario
    currentUser = currentUserFromSession;
    currentUserDisplay.textContent = currentUser;

    // Función para obtener la clave de almacenamiento específica del usuario
    const getStorageKey = (key) => `${key}_${currentUser}`;

    // --- Funciones de Audio ---
    /**
     * Reproduce un archivo de sonido.
     * @param {string} soundFile - La ruta al archivo de sonido (ej. 'sounds/add.mp3').
     */
    function playSound(soundFile) {
        try {
            const audio = new Audio(soundFile);
            audio.volume = 0.7; // Ajusta el volumen si es necesario (0.0 a 1.0)
            audio.play();
        } catch (error) {
            console.error(`No se pudo reproducir el sonido: ${soundFile}`, error);
        }
    }

    // --- Funciones de Inicialización ---
    function inicializarApp() {
        const localGastos = JSON.parse(localStorage.getItem(getStorageKey('gastos'))) || [];
        const gastosActualizados = generarGastosRecurrentes(localGastos);
        // Asignar la lista (potencialmente actualizada con recurrentes) a la variable global.
        gastos = gastosActualizados;
        cuentas = JSON.parse(localStorage.getItem(getStorageKey('cuentas'))) || [...CUENTAS_PREDETERMINADAS];
        localStorage.setItem(getStorageKey('cuentas'), JSON.stringify(cuentas));
        monthlyBudget = parseFloat(localStorage.getItem(getStorageKey('monthlyBudget'))) || 0;
        budgetAmountInput.value = monthlyBudget > 0 ? monthlyBudget : '';
        fechaInput.value = new Date().toISOString().split('T')[0];
        populateAccountSelects();
        renderAccountsList(); 
        actualizarResumenesGlobales(); // ¡Clave! Dibuja los gráficos y resúmenes al inicio.
        renderGastos(gastos, filtroInput.value);
    }

    function renderGastos(gastosParaRenderizar = gastos, filtro = '') {
        // 1. Filtrar por cuenta seleccionada
        let gastosVisibles = cuentaFiltro === 'todas' 
            ? [...gastosParaRenderizar] 
            : gastosParaRenderizar.filter(g => g.cuenta === cuentaFiltro);

        // 2. Filtrar por recurrentes si está activado (¡ESTA LÓGICA FALTABA!)
        if (recurrentesFiltro) {
            gastosVisibles = gastosVisibles.filter(g => g.isRecurrent);
        }

        // 3. Filtrar por texto de búsqueda (sobre la lista ya filtrada por cuenta/recurrente)
        const filtroLowerCase = filtro.toLowerCase();
        let gastosFiltrados = gastosVisibles.filter(gasto => {
            const descripcion = (gasto.descripcion || '').toLowerCase();
            const categoria = gasto.categoria.toLowerCase();
            return descripcion.includes(filtroLowerCase) || categoria.includes(filtroLowerCase);
        });

        // 4. Ordenar el resultado final
        gastosFiltrados.sort((a, b) => {
            if (sortState.by === 'fecha') {
                const dateA = new Date(a.fecha);
                const dateB = new Date(b.fecha);
                return sortState.order === 'asc' ? dateA - dateB : dateB - dateA;
            } else { // 'monto'
                return sortState.order === 'asc' ? a.monto - b.monto : b.monto - a.monto;
            }
        });

        // 5. Actualizar UI de los botones de ordenación
        updateSortButtonsUI();

        // Renderizar lista
        gastosList.innerHTML = '';
        if (gastosVisibles.length === 0 && filtro === '' && cuentaFiltro === 'todas' && !recurrentesFiltro) { // Mensaje si no hay gastos en total y sin filtros
            gastosList.innerHTML = '<p class="text-center text-gray-500 py-8 italic">No hay gastos registrados. ¡Agrega uno!</p>';
        } else if (gastosFiltrados.length === 0) { // Mensaje si no hay resultados para el filtro
            gastosList.innerHTML = `<p class="text-center text-gray-500 py-8 italic">No se encontraron gastos para "${filtro}"</p>`;
        } else {
            gastosFiltrados.forEach((gasto, index) => {
                const item = document.createElement('div');
                item.className = 'flex justify-between items-center p-4 bg-gray-50 rounded-md slide-in';
                item.dataset.id = gasto.id; // ¡Importante! Añadimos el ID para poder encontrarlo luego.
                item.innerHTML = `
                    <div class="flex-1">
                        <h4 class="font-medium text-gray-900 flex items-center">${gasto.descripcion || gasto.categoria}
                            ${gasto.isRecurrent ? '<span class="ml-2 text-blue-500" title="Gasto Recurrente">🔄</span>' : ''}
                        </h4>
                        <p class="text-sm text-gray-600">${gasto.cuenta} • ${gasto.categoria} • ${new Date(gasto.fecha + 'T00:00:00').toLocaleDateString('es-ES')}</p>
                    </div>
                    <div class="text-right">
                        <span class="text-lg font-bold text-red-600">${gasto.currency === 'VES' ? 'Bs. ' : '$'}${gasto.monto.toFixed(2)}</span>
                        <button data-id="${gasto.id}"
                                aria-label="Editar gasto: ${gasto.descripcion || gasto.categoria}" 
                                class="js-edit-gasto ml-4 px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 transition-colors text-sm">
                            Editar
                        </button>
                        <button data-id="${gasto.id}"
                                aria-label="Eliminar gasto: ${gasto.descripcion || gasto.categoria}"
                                class="js-delete-gasto ml-4 px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors text-sm">
                            Eliminar
                        </button>
 
                    </div>
                `;
                gastosList.appendChild(item);
            });
        }
    }

    // Evento para abrir el formulario de nuevo gasto
    openGastoFormBtn.addEventListener('click', () => {
        enterEditMode(null); // Llamamos a enterEditMode sin ID para abrir el formulario en modo "crear"
    });

    // Evento para el cambio de moneda en el formulario
    currencyToggle.addEventListener('change', () => {
        const isVes = currencyToggle.checked;
        if (isVes) {
            montoLabel.textContent = 'Monto (Bs.)';
        } else {
            montoLabel.textContent = 'Monto ($)';
        }
    });

    // Función para manejar el envío del formulario (crear o actualizar)
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Validar el formulario antes de enviarlo
        if (!validateForm()) {
            formErrorSummary.textContent = 'El formulario contiene errores. Por favor, revisa los campos marcados en rojo.';
            formErrorSummary.classList.remove('hidden');
            return;
        }
        
        let localGastos = JSON.parse(localStorage.getItem(getStorageKey('gastos'))) || [];

        if (editingId) {
            // --- Lógica de Actualización ---
            const updatedId = editingId; // Guardamos el ID antes de que se limpie
            const gastoIndex = localGastos.findIndex(g => g.id === editingId);
            if (gastoIndex > -1) {
                const monto = parseFloat(montoInput.value);
                const fecha = fechaInput.value;
                const cuenta = cuentaSelect.value;
                const categoria = categoriaSelect.value;
                const descripcion = descripcionInput.value.trim();
                const isRecurrent = isRecurrentCheckbox.checked;
                // Preservar el ID original al actualizar
                localGastos[gastoIndex] = { ...localGastos[gastoIndex], monto, fecha, cuenta, categoria, descripcion: descripcion || '', isRecurrent, currency: currencyToggle.checked ? 'VES' : 'USD' };
                showToast('Gasto actualizado con éxito.', 'success');
                playSound('sounds/edit.mp3');
                gastos = localGastos; // Actualizar el array en memoria
            }
        } else {
            // --- Comprobación de Presupuesto antes de Crear ---
            const montoNuevoGasto = parseFloat(montoInput.value);
            const esMonedaPresupuesto = !currencyToggle.checked; // true si es USD

            if (monthlyBudget > 0 && esMonedaPresupuesto) {
                const now = new Date();
                const gastosDelMesActual = localGastos.filter(g => {
                    const fechaGasto = new Date(g.fecha + 'T00:00:00');
                    return fechaGasto.getFullYear() === now.getFullYear() && fechaGasto.getMonth() === now.getMonth();
                });
                const totalMesActualUSD = gastosDelMesActual.filter(g => g.currency === 'USD' || !g.currency).reduce((sum, gasto) => sum + gasto.monto, 0);

                if (totalMesActualUSD + montoNuevoGasto > monthlyBudget) {
                    showToast('No se puede agregar el gasto, excedería tu presupuesto mensual.', 'error', 5000);
                    return; // Detiene el proceso de agregar el gasto
                }
            }
            // --- Lógica de Creación ---
            const nuevoGasto = {
                // Usar crypto.randomUUID() para IDs más robustos si el navegador lo soporta
                id: self.crypto?.randomUUID() || Date.now().toString() + Math.random(),
                monto: parseFloat(montoInput.value),
                fecha: fechaInput.value,
                cuenta: cuentaSelect.value,
                categoria: categoriaSelect.value,
                descripcion: descripcionInput.value.trim() || '',
                isRecurrent: isRecurrentCheckbox.checked,
                currency: currencyToggle.checked ? 'VES' : 'USD'
            };
            localGastos.push(nuevoGasto);
            gastos = localGastos; // Actualizar el array en memoria
            showToast('Gasto agregado con éxito.', 'success');
            playSound('sounds/add.mp3');
        }

        localStorage.setItem(getStorageKey('gastos'), JSON.stringify(localGastos));
        actualizarResumenesGlobales(); // Actualiza totales y gráficos
        renderGastos(gastos, filtroInput.value); // Renderizar con el filtro actual
        
        if (closeFormModal) {
            closeFormModal();
        }

        // Si estábamos editando, aplicar la animación de flash
        if (updatedId) {
            // Usamos un pequeño timeout para dar tiempo al DOM a actualizarse tras el renderizado
            setTimeout(() => {
                const updatedItem = gastosList.querySelector(`[data-id="${updatedId}"]`);
                if (updatedItem) {
                    updatedItem.classList.add('item-updated');
                    updatedItem.addEventListener('animationend', () => updatedItem.classList.remove('item-updated'), { once: true });
                }
            }, 50);
        }
    });

    function resetForm() {
        form.reset(); // Método más eficiente para limpiar el formulario
        fechaInput.value = new Date().toISOString().split('T')[0];
        formErrorSummary.classList.add('hidden');
        clearValidation();
    }

    function enterEditMode(id) {
        editingId = id;
        let modalTitle = 'Agregar Nuevo Gasto';

        if (id) { // Modo edición
            const gastoAEditar = gastos.find(g => g.id === id);
            if (!gastoAEditar) return;
            modalTitle = 'Editar Gasto';
            // Llenar el formulario
            montoInput.value = gastoAEditar.monto;
            fechaInput.value = gastoAEditar.fecha;
            cuentaSelect.value = gastoAEditar.cuenta;
            categoriaSelect.value = gastoAEditar.categoria;
            descripcionInput.value = gastoAEditar.descripcion || '';
            isRecurrentCheckbox.checked = gastoAEditar.isRecurrent;
            currencyToggle.checked = gastoAEditar.currency === 'VES';
        } else { // Modo creación
            resetForm();
        }

        // Disparar el evento change para actualizar la etiqueta de monto
        currencyToggle.dispatchEvent(new Event('change'));

        // Crear los botones del pie de página del modal
        const footer = document.createElement('div');
        footer.className = 'w-full flex justify-end space-x-3';
        
        const cancelButton = document.createElement('button');
        cancelButton.type = 'button';
        cancelButton.textContent = 'Cancelar';
        cancelButton.className = 'px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500';
        cancelButton.onclick = () => closeFormModal();

        const submitButton = document.createElement('button');
        submitButton.type = 'submit'; // Importante: debe ser 'submit'
        submitButton.setAttribute('form', 'gastoForm'); // Asocia el botón con el formulario
        submitButton.textContent = id ? 'Guardar Cambios' : 'Agregar Gasto';
        submitButton.className = `px-4 py-2 text-white rounded-md transition-colors ${id ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'}`;

        footer.appendChild(cancelButton);
        footer.appendChild(submitButton);

        // Mostrar el modal
        closeFormModal = showContentModal({
            title: modalTitle,
            contentElement: form,
            footerContent: footer,
            onClose: exitEditMode // Limpia el estado al cerrar
        });

        montoInput.focus();
    }

    function exitEditMode() {
        clearValidation(); // Limpiar cualquier mensaje de error de validación
        editingId = null;
        closeFormModal = null;
        // Devolver el formulario a su contenedor oculto
        document.getElementById('gastoFormContainer').appendChild(form);
        resetForm();
    }

    // --- Lógica de Validación Visual ---

    function validateForm() {
        clearValidation();
        let isValid = true;

        // Validar Monto
        if (!montoInput.value || parseFloat(montoInput.value) <= 0) {
            isValid = false;
            showError(montoInput, 'montoError');
        }

        // Validar Fecha
        if (!fechaInput.value) {
            isValid = false;
            showError(fechaInput, 'fechaError');
        }

        // Validar Cuenta
        if (!cuentaSelect.value) {
            isValid = false;
            showError(cuentaSelect, 'cuentaError');
        }

        // Validar Categoría
        if (!categoriaSelect.value) {
            isValid = false;
            showError(categoriaSelect, 'categoriaError');
        }

        return isValid;
    }

    function showError(inputElement, errorId) {
        inputElement.classList.add('invalid-input');
        inputElement.setAttribute('aria-invalid', 'true');
        inputElement.setAttribute('aria-describedby', errorId);
        const errorMessage = document.getElementById(errorId);
        if (errorMessage && errorMessage.classList.contains('error-message')) {
            errorMessage.classList.remove('hidden');
        }
    }

    function clearError(inputElement) {
        inputElement.classList.remove('invalid-input');
        inputElement.removeAttribute('aria-invalid');
        inputElement.removeAttribute('aria-describedby');
        const errorMessage = document.getElementById(inputElement.getAttribute('aria-describedby'));
        if (errorMessage && errorMessage.classList.contains('error-message')) {
            errorMessage.classList.add('hidden');
        }
    }

    function clearValidation() {
        formErrorSummary.classList.add('hidden');
        [montoInput, fechaInput, categoriaSelect, cuentaSelect].forEach(clearError);
    }

    // Añadir listeners para validación en tiempo real
    montoInput.addEventListener('input', () => clearError(montoInput));
    fechaInput.addEventListener('input', () => clearError(fechaInput));
    categoriaSelect.addEventListener('change', () => clearError(categoriaSelect));
    cuentaSelect.addEventListener('change', () => clearError(cuentaSelect));


    // --- Lógica de Ordenación ---

    function handleSort(newSortBy) {
        if (sortState.by === newSortBy) {
            // Si se hace clic en el mismo botón, se invierte el orden
            sortState.order = sortState.order === 'asc' ? 'desc' : 'asc';
        } else {
            // Si se cambia el criterio, se establece por defecto a descendente
            sortState.by = newSortBy;
            sortState.order = 'desc';
        }
        renderGastos(gastos, filtroInput.value);
    }

    summaryWeeklyBtn.addEventListener('click', () => { 
        summaryView = 'semanal'; 
        handleFilterChange(); 
    });
    summaryMonthlyBtn.addEventListener('click', () => { 
        summaryView = 'mensual'; 
        handleFilterChange(); 
    });

    function updateSortButtonsUI() {
        const arrow = sortState.order === 'asc' ? '↑' : '↓';
        
        // Limpiar botones
        sortByDateButton.innerHTML = `Fecha`;
        sortByAmountButton.innerHTML = `Monto`;
        sortByDateButton.classList.remove('bg-blue-100', 'text-blue-700');
        sortByAmountButton.classList.remove('bg-blue-100', 'text-blue-700');
        sortByDateButton.removeAttribute('aria-sort');
        sortByAmountButton.removeAttribute('aria-sort');

        // Aplicar estilos al botón activo
        const activeButton = sortState.by === 'fecha' ? sortByDateButton : sortByAmountButton;
        const sortOrder = sortState.order === 'asc' ? 'ascending' : 'descending';
        
        activeButton.innerHTML = `${sortState.by === 'fecha' ? 'Fecha' : 'Monto'} <span class="text-xs" aria-hidden="true">${arrow}</span>`;
        activeButton.classList.add('bg-blue-100', 'text-blue-700');
        activeButton.setAttribute('aria-sort', sortOrder);
    }

    // Event listener para el campo de búsqueda
    filtroInput.addEventListener('input', (e) => {
        renderGastos(gastos, e.target.value);
    });

    sortByDateButton.addEventListener('click', () => handleSort('fecha'));
    sortByAmountButton.addEventListener('click', () => handleSort('monto'));

    // Event listener para añadir cuenta
    addAccountButton.addEventListener('click', handleAddAccount);

    // Event listener para eliminar cuentas (usando delegación)
    accountsListContainer.addEventListener('click', handleDeleteAccount);

    // Event listener para filtro de recurrentes
    recurrentFilterCheckbox.addEventListener('change', (e) => {
        handleFilterChange();
    });

    // Event listener para filtro de cuenta
    accountFilterSelect.addEventListener('change', (e) => {
        handleFilterChange();
    });

    // Event listener para guardar presupuesto
    saveBudgetButton.addEventListener('click', handleSaveBudget);

    // Event listener para el rango del gráfico
    chartRangeButtons.addEventListener('click', handleChartRangeChange);

    // Event listener para cambiar vista del gráfico de distribución
    distributionChartToggle.addEventListener('click', handleDistributionChartViewChange);

    // Event listener para cerrar sesión
    logoutButton.addEventListener('click', () => {
        sessionStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    });

    // Event listener para eliminar todos los datos
    deleteAllDataBtn.addEventListener('click', handleDeleteAllData);

    // Event listener para exportar a PDF
    exportPdfButton.addEventListener('click', exportToPDF);

    // Manejador de eventos para la lista de gastos (usando delegación)
    gastosList.addEventListener('click', (e) => {
        const target = e.target.closest('button');
        if (!target) return;

        const id = target.dataset.id;

        // Lógica para eliminar
        if (target.classList.contains('js-delete-gasto')) {
            const itemElement = target.closest('.slide-in');
            showConfirmModal('¿Estás seguro de eliminar este gasto?', () => {
                if (itemElement) { // Asegurarnos de que el elemento existe
                    // 1. Actualizar los datos en segundo plano
                    let localGastos = JSON.parse(localStorage.getItem(getStorageKey('gastos'))) || [];
                    const gastosActualizados = localGastos.filter(g => g.id !== id);
                    localStorage.setItem(getStorageKey('gastos'), JSON.stringify(gastosActualizados));
                    gastos = gastosActualizados; // Actualizar el array en memoria.

                    // 2. Aplicar la animación de salida
                    itemElement.classList.add('item-deleting');

                    // 3. Escuchar el final de la animación para limpiar y actualizar la UI
                    itemElement.addEventListener('animationend', () => {
                        itemElement.remove(); // Eliminar solo este elemento del DOM
                        actualizarResumenesGlobales(); // Recalcular totales y gráficos
                        showToast('Gasto eliminado.', 'info');
                        playSound('sounds/delete.mp3');
                    }, { once: true }); // El listener se ejecuta una sola vez y se auto-elimina
                }
            }, { confirmText: 'Eliminar' });
        } else if (target.classList.contains('js-edit-gasto')) {
            // Lógica para editar
            enterEditMode(id);
        }
    });

    /**
     * Función central para manejar cambios en los filtros.
     * Actualiza el estado del filtro y luego refresca toda la UI.
     */
    function handleFilterChange() {
        cuentaFiltro = accountFilterSelect.value;
        recurrentesFiltro = recurrentFilterCheckbox.checked;
        actualizarResumenesGlobales();
        renderGastos(gastos, filtroInput.value);
    }

    /**
     * Devuelve un array de gastos después de aplicar los filtros globales
     * (cuenta y recurrentes). No aplica el filtro de búsqueda de texto.
     */
    function obtenerGastosVisibles() {
        // 1. Filtrar por cuenta seleccionada
        let gastosVisibles = cuentaFiltro === 'todas' 
            ? [...gastos] 
            : gastos.filter(g => g.cuenta === cuentaFiltro);

        // 2. Filtrar por recurrentes si está activado
        if (recurrentesFiltro) {
            gastosVisibles = gastosVisibles.filter(g => g.isRecurrent);
        }
        return gastosVisibles;
    }
    /**
     * Actualiza todos los componentes de resumen (total, gráficos, etc.)
     * basándose en los filtros actuales.
     */
    function actualizarResumenesGlobales() {
        const gastosVisibles = obtenerGastosVisibles();
        const totalUSD = gastosVisibles.filter(g => g.currency === 'USD' || !g.currency).reduce((sum, gasto) => sum + gasto.monto, 0);
        const totalVES = gastosVisibles.filter(g => g.currency === 'VES').reduce((sum, gasto) => sum + gasto.monto, 0);

        let totalText = [];
        if (totalUSD > 0) totalText.push(`$${totalUSD.toFixed(2)}`);
        if (totalVES > 0) totalText.push(`Bs. ${totalVES.toFixed(2)}`);

        totalSummary.textContent = `Total: ${totalText.join(' + ') || '$0.00'}`;

        renderSummary(gastosVisibles);
        actualizarGraficoEvolucion(gastosVisibles);
        actualizarGraficoCategorias(gastosVisibles);
    }
    // --- Lógica de Resumen Periódico ---

    function renderSummary(gastosDelPeriodoFiltrado) {
        const now = new Date();
        let startDate, endDate;

        if (summaryView === 'semanal') {
            // Calcular inicio y fin de la semana actual (Lunes a Domingo)
            const dayOfWeek = now.getDay(); // 0 (Dom) a 6 (Sáb)
            const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Ajuste para que Lunes sea el primer día
            startDate = new Date(now.setDate(diff));
            endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + 6);
            
            summaryPeriodEl.textContent = 'esta semana';
            summaryWeeklyBtn.classList.add('bg-blue-500', 'text-white');
            summaryMonthlyBtn.classList.remove('bg-blue-500', 'text-white');
            budgetProgressContainer.classList.add('hidden'); // Ocultar presupuesto en vista semanal

        } else { // 'mensual'
            // Calcular inicio y fin del mes actual
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);

            summaryPeriodEl.textContent = 'este mes';
            summaryMonthlyBtn.classList.add('bg-blue-500', 'text-white');
            summaryWeeklyBtn.classList.remove('bg-blue-500', 'text-white');
        }

        // Poner la hora a 00:00:00 para el inicio y 23:59:59 para el fin para incluir todo el día
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);

        const gastosDelPeriodo = gastosDelPeriodoFiltrado.filter(gasto => {
            // La fecha del gasto debe ser un objeto Date para comparar
            // El formato 'YYYY-MM-DD' se interpreta como UTC, hay que ajustarlo
            const fechaGasto = new Date(gasto.fecha + 'T00:00:00');
            return fechaGasto >= startDate && fechaGasto <= endDate;
        });

        const totalUSD = gastosDelPeriodo.filter(g => g.currency === 'USD' || !g.currency).reduce((sum, gasto) => sum + gasto.monto, 0);
        const totalVES = gastosDelPeriodo.filter(g => g.currency === 'VES').reduce((sum, gasto) => sum + gasto.monto, 0);

        let summaryText = [];
        if (totalUSD > 0) summaryText.push(`$${totalUSD.toFixed(2)}`);
        if (totalVES > 0) summaryText.push(`Bs. ${totalVES.toFixed(2)}`);
        summaryTotalEl.textContent = summaryText.join(' + ') || '$0.00';

        const totalDelPeriodo = totalUSD; // Usamos USD como base para el presupuesto por ahora

        // Actualizar UI del presupuesto si estamos en vista mensual
        if (summaryView === 'mensual' && monthlyBudget > 0) {
            budgetProgressContainer.classList.remove('hidden');
            const percentage = Math.min((totalDelPeriodo / monthlyBudget) * 100, 100);
            
            budgetProgressBar.style.width = `${percentage}%`;
            
            // Limpiar clases de color anteriores
            budgetProgressBar.classList.remove('bg-green-500', 'bg-yellow-500', 'bg-red-500');

            if (percentage < 75) {
                budgetProgressBar.classList.add('bg-green-500');
            } else if (percentage < 100) {
                budgetProgressBar.classList.add('bg-yellow-500');
            } else {
                budgetProgressBar.classList.add('bg-red-500');
            }

            budgetProgressText.textContent = `$${totalDelPeriodo.toFixed(2)} de $${monthlyBudget.toFixed(2)}`;

        } else {
            budgetProgressContainer.classList.add('hidden');
        }
    }

    // Gráfico de líneas para mostrar la evolución de gastos
    function actualizarGraficoEvolucion(gastosParaGrafico) {
        if (gastoChart) {
            gastoChart.destroy();
        }

        // 1. Preparar los datos para los últimos 30 días
        const dailyTotals = new Map();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Establecer color de texto por defecto para los gráficos en modo oscuro
        Chart.defaults.color = '#9ca3af'; // gray-400

        // Usar el estado chartDateRange para el bucle
        for (let i = chartDateRange - 1; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            const dateString = date.toISOString().split('T')[0];
            dailyTotals.set(dateString, 0);
        }

        updateChartRangeButtonsUI();

        // 2. Sumar los gastos de los últimos 30 días
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(today.getDate() - 29);

        gastosParaGrafico.forEach(gasto => {
            const gastoDate = new Date(gasto.fecha + 'T00:00:00');
            if (gastoDate >= thirtyDaysAgo && gastoDate <= today) {
                const dateString = gasto.fecha;
                dailyTotals.set(dateString, (dailyTotals.get(dateString) || 0) + gasto.monto);
            }
        });

        const labels = Array.from(dailyTotals.keys()).map(dateStr => new Date(dateStr + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }));
        const data = Array.from(dailyTotals.values());

        // 3. Crear el nuevo gráfico de líneas
        gastoChart = new Chart(chartCanvas, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Gastos Diarios',
                    data,
                    borderColor: 'rgb(59, 130, 246)', // blue-500
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    fill: true,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 800, // Duración de la animación en milisegundos
                    easing: 'easeOutQuad', // Efecto de desaceleración suave
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    x: {
                        grid: { display: false }
                    }
                }
            }
        });
    }

    // Gráfico de anillo para mostrar la distribución por categoría
    function actualizarGraficoCategorias(gastosParaGrafico) {
        if (gastoChartCategorias) {
            gastoChartCategorias.destroy();
        }

        let dataMap = new Map();
        let chartLabel = '';

        if (distributionChartView === 'categoria') {
            chartLabel = 'Gastos por Categoría';
            distributionChartTitle.textContent = 'Distribución por Categoría';
            gastosParaGrafico.forEach(gasto => {
                dataMap.set(gasto.categoria, (dataMap.get(gasto.categoria) || 0) + gasto.monto);
            });
        } else { // 'cuenta'
            chartLabel = 'Gastos por Cuenta';
            distributionChartTitle.textContent = 'Distribución por Cuenta';
            gastosParaGrafico.forEach(gasto => {
                dataMap.set(gasto.cuenta, (dataMap.get(gasto.cuenta) || 0) + gasto.monto);
            });
        }

        updateDistributionChartToggleUI();

        const labels = Array.from(dataMap.keys());
        const data = Array.from(dataMap.values());
        const colors = labels.map(label => generarColorParaString(label));
        
        gastoChartCategorias = new Chart(categoryChartCanvas, {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{
                    label: chartLabel,
                    data,
                    backgroundColor: colors,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    animateScale: true, // Anima el gráfico creciendo desde el centro
                    animateRotate: true, // Anima el gráfico rotando al aparecer
                    duration: 800
                },
                plugins: {
                    legend: { position: 'top' }
                },
                onClick: (event, elements) => {
                    if (elements.length > 0) {
                        const chartElement = elements[0];
                        const selectedLabel = gastoChartCategorias.data.labels[chartElement.index];

                        if (distributionChartView === 'categoria') {
                            filtroInput.value = selectedLabel;
                            renderGastos(gastos, selectedLabel);
                        } else { // 'cuenta'
                            accountFilterSelect.value = selectedLabel;
                            handleFilterChange();
                        }
                    }
                }
            }
        });
    }

    /**
     * Genera un color HSL único y consistente a partir de un string.
     * @param {string} str El texto para generar el color (ej. "Comida").
     * @returns {string} Un color en formato HSL (ej. 'hsl(120, 70%, 45%)').
     */
    function generarColorParaString(str) {
        // Constante de la proporción áurea para una buena distribución de colores
        const GOLDEN_RATIO_CONJUGATE = 0.61803398875;
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = str.charCodeAt(i) + ((hash << 5) - hash);
            hash = hash & hash; // Convertir a 32bit integer
        }
        const hue = (hash * GOLDEN_RATIO_CONJUGATE * 360) % 360;
        // Usamos HSL para generar colores vibrantes y distinguibles
        return `hsl(${hue}, 80%, 40%)`;
    }

    function handleChartRangeChange(e) {
        const button = e.target.closest('button');
        if (button && button.dataset.range) {
            chartDateRange = parseInt(button.dataset.range, 10);
            renderGastos(gastos, filtroInput.value);
        }
    }

    function handleDistributionChartViewChange(e) {
        const button = e.target.closest('button');
        if (button && button.dataset.view) {
            distributionChartView = button.dataset.view;
            renderGastos(gastos, filtroInput.value); // Esto redibujará los gráficos
        }
    }

    function updateDistributionChartToggleUI() {
        const buttons = distributionChartToggle.querySelectorAll('button');
        buttons.forEach(button => {
            button.classList.remove('bg-blue-500', 'text-white');
            if (button.dataset.view === distributionChartView) {
                button.classList.add('bg-blue-500', 'text-white');
            }
        });
    }

    function updateChartRangeButtonsUI() {
        const buttons = chartRangeButtons.querySelectorAll('button');
        buttons.forEach(button => {
            button.classList.remove('bg-blue-500', 'text-white');
            if (parseInt(button.dataset.range, 10) === chartDateRange) {
                button.classList.add('bg-blue-500', 'text-white');
            }
        });
    }

    function handleAccountFilterChange() {
        cuentaFiltro = accountFilterSelect.value;
        renderGastos(gastos, filtroInput.value);
    }

    // --- Lógica de Generación Automática de Gastos Recurrentes ---
    function generarGastosRecurrentes(gastos) {
        const lastCheckStr = localStorage.getItem(getStorageKey('lastRecurrentCheck'));
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];

        // Si es la primera vez que se ejecuta, solo guardar la fecha y salir.
        if (!lastCheckStr) {
            localStorage.setItem(getStorageKey('lastRecurrentCheck'), todayStr);
            return gastos;
        }

        const lastCheck = new Date(lastCheckStr);
        
        // Comprobar si hemos entrado en un nuevo mes
        if (today.getFullYear() > lastCheck.getFullYear() || today.getMonth() > lastCheck.getMonth()) {
            console.log('Nuevo mes detectado. Generando gastos recurrentes...');
            const gastosRecurrentesPlantilla = gastos.filter(g => g.isRecurrent);
            let nuevosGastosGenerados = [];

            gastosRecurrentesPlantilla.forEach(plantilla => {
                const diaOriginal = new Date(plantilla.fecha + 'T00:00:00').getDate();
                
                // Calcular la fecha para el nuevo gasto en el mes actual
                const fechaNuevoGasto = new Date(today.getFullYear(), today.getMonth(), diaOriginal);
                // Ajustar si el día no existe en el mes actual (ej. 31 en Febrero)
                if (fechaNuevoGasto.getMonth() !== today.getMonth()) {
                    fechaNuevoGasto.setDate(0); // Va al último día del mes anterior (que es el actual)
                }

                const fechaNuevoGastoStr = fechaNuevoGasto.toISOString().split('T')[0];

                // Comprobar si ya existe un gasto similar este mes para evitar duplicados
                const yaExiste = gastos.some(g => 
                    (g.descripcion === plantilla.descripcion || g.categoria === plantilla.categoria) && // Comprobar desc o cat
                    g.monto === plantilla.monto &&
                    new Date(g.fecha + 'T00:00:00').getFullYear() === today.getFullYear() &&
                    new Date(g.fecha + 'T00:00:00').getMonth() === today.getMonth()
                );

                if (!yaExiste) {
                    const nuevoGasto = {
                        ...plantilla, // Copia todas las propiedades
                        id: Date.now().toString() + Math.random(),
                        fecha: fechaNuevoGastoStr,
                    };
                    nuevosGastosGenerados.push(nuevoGasto); // Solo para el contador del alert
                }
            });

            if (nuevosGastosGenerados.length > 0) {
                const gastosActualizados = [...gastos, ...nuevosGastosGenerados];
                localStorage.setItem(getStorageKey('gastos'), JSON.stringify(gastosActualizados));
                showToast(`${nuevosGastosGenerados.length} gasto(s) recurrente(s) ha(n) sido añadido(s) para este mes.`, 'info');
                // Actualizar la fecha del último chequeo
                localStorage.setItem(getStorageKey('lastRecurrentCheck'), todayStr);
                return gastosActualizados;
            }
        }
        // Si no hay cambios, devolver los gastos originales
        return gastos;
    }

    // --- Lógica de Cuentas ---
    function handleAddAccount() {
        const newName = newAccountNameInput.value.trim();
        if (newName && !cuentas.find(c => c.toLowerCase() === newName.toLowerCase())) {
            cuentas.push(newName);
            localStorage.setItem(getStorageKey('cuentas'), JSON.stringify(cuentas));
            newAccountNameInput.value = '';
            populateAccountSelects(); // Actualiza los dropdowns
            renderAccountsList(); // Vuelve a dibujar la lista de cuentas
            showToast(`Cuenta "${newName}" añadida.`, 'success');
        } else if (!newName) {
            showToast('El nombre de la cuenta no puede estar vacío.', 'error');
        } else {
            showToast('Esa cuenta ya existe.', 'error');
        }
    }

    function handleDeleteAccount(e) {
        if (!e.target.classList.contains('js-delete-account')) return;

        const accountName = e.target.dataset.account;

        // No permitir eliminar cuentas predeterminadas
        if (CUENTAS_PREDETERMINADAS.includes(accountName)) {
            showToast(`La cuenta "${accountName}" es predeterminada y no se puede eliminar.`, 'error');
            return;
        }

        // Validar si la cuenta está en uso
        const isAccountInUse = gastos.some(gasto => gasto.cuenta === accountName);
        if (isAccountInUse) {
            showToast(`No se puede eliminar la cuenta "${accountName}" porque tiene gastos asociados.`, 'error', 5000);
            return;
        }

        showConfirmModal(`¿Estás seguro de que quieres eliminar la cuenta "${accountName}"?`, () => {
             // Filtrar la cuenta a eliminar
             cuentas = cuentas.filter(c => c !== accountName);
             // Guardar el estado actualizado
             localStorage.setItem(getStorageKey('cuentas'), JSON.stringify(cuentas));
             // Actualizar la UI
             populateAccountSelects();
             renderAccountsList();
             showToast(`Cuenta "${accountName}" eliminada.`, 'info');
 
             // Si la cuenta eliminada era el filtro activo, resetearlo
             if (cuentaFiltro === accountName) {
                 accountFilterSelect.value = 'todas';
                 handleAccountFilterChange();
             }
        }, { confirmText: 'Eliminar' });
    }

    function populateAccountSelects() {
        // Limpiar selects
        cuentaSelect.innerHTML = '';
        accountFilterSelect.innerHTML = '';

        // Poblar select del formulario
        const formDefaultOption = new Option('Selecciona una cuenta', '');
        cuentaSelect.add(formDefaultOption);
        cuentas.forEach(cuenta => {
            const option = new Option(cuenta, cuenta);
            cuentaSelect.add(option);
        });

        // Poblar select del filtro
        const filterDefaultOption = new Option('Todas las cuentas', 'todas');
        accountFilterSelect.add(filterDefaultOption);
        cuentas.sort().forEach(cuenta => {
            const option = new Option(cuenta, cuenta);
            accountFilterSelect.add(option);
        });
    }

    function renderAccountsList() {
        accountsListContainer.innerHTML = '';
        cuentas.forEach(cuenta => {
            const accountItem = document.createElement('div');
            accountItem.className = 'flex justify-between items-center p-2 bg-gray-50 rounded';
            
            let deleteButtonHtml = '';
            // Solo mostrar el botón de eliminar si no es una cuenta predeterminada
            if (!CUENTAS_PREDETERMINADAS.includes(cuenta)) {
                deleteButtonHtml = `<button data-account="${cuenta}" class="js-delete-account text-red-500 hover:text-red-700 text-sm font-semibold">Eliminar</button>`;
            }

            accountItem.innerHTML = `
                <span class="text-gray-700">${cuenta}</span>
                ${deleteButtonHtml}
            `;
            accountsListContainer.appendChild(accountItem);
        });
    }

    // --- Lógica de Presupuesto ---
    function handleSaveBudget() {
        const newBudget = parseFloat(budgetAmountInput.value);
        if (!isNaN(newBudget) && newBudget >= 0) {
            monthlyBudget = newBudget;
            localStorage.setItem(getStorageKey('monthlyBudget'), monthlyBudget);
            showToast('Presupuesto guardado con éxito.', 'success');
        } else {
            showToast('Por favor, introduce un monto de presupuesto válido.', 'error');
        }
    }

    // --- Lógica de Exportación a PDF ---
    function exportToPDF() {

        if (gastos.length === 0) {
            showToast('No hay gastos para exportar.', 'info');
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Título
        doc.setFontSize(18);
        doc.text('Reporte de Gastos', 14, 22);

        // Subtítulo con rango de fechas
        const fechas = gastos.map(g => new Date(g.fecha));
        const minDate = new Date(Math.min.apply(null, fechas));
        const maxDate = new Date(Math.max.apply(null, fechas));
        const dateRange = `Desde ${minDate.toLocaleDateString('es-ES')} hasta ${maxDate.toLocaleDateString('es-ES')}`;
        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(dateRange, 14, 29);

        // Preparar datos para la tabla
        const tableColumn = ["Fecha", "Descripción", "Categoría", "Cuenta", "Recurrente", "Monto"];
        const tableRows = [];

        gastos.forEach(gasto => {
            const gastoData = [
                new Date(gasto.fecha + 'T00:00:00').toLocaleDateString('es-ES'),
                gasto.descripcion || '-',
                gasto.categoria,
                gasto.cuenta,
                gasto.isRecurrent ? 'Sí' : 'No',
                `$${gasto.monto.toFixed(2)}`
            ];
            tableRows.push(gastoData);
        });

        const total = gastos.reduce((sum, gasto) => sum + gasto.monto, 0);
        const totalRow = [{ content: 'Total', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold' } }, { content: `$${total.toFixed(2)}`, styles: { fontStyle: 'bold' } }];
        tableRows.push(totalRow);
        // Nota: La exportación a PDF aún no distingue monedas. Se podría mejorar en el futuro.
        // Crear la tabla
        doc.autoTable({
            head: [tableColumn],
            body: tableRows,
            startY: 35,
        });

        // Descargar el PDF
        doc.save('gastos.pdf');
    }

    // Iniciar la aplicación
    inicializarApp();

    /**
     * Maneja la eliminación de todos los datos del usuario (gastos y presupuesto).
     */
    function handleDeleteAllData() {
        const message = '¿Estás seguro de que quieres eliminar todos tus datos? Se borrará tu historial de gastos y tu presupuesto. Esta acción es irreversible.';
        showConfirmModal(message, () => {
            // 1. Limpiar los datos en memoria
            gastos = [];
            monthlyBudget = 0;

            // 2. Limpiar los datos en localStorage
            localStorage.removeItem(getStorageKey('gastos'));
            localStorage.removeItem(getStorageKey('monthlyBudget'));
            localStorage.removeItem(getStorageKey('lastRecurrentCheck')); // ¡Clave! Eliminar el registro de gastos recurrentes.

            // 3. Actualizar la UI
            budgetAmountInput.value = ''; // Limpiar el campo de presupuesto
            actualizarResumenesGlobales(); // Esto recalcula totales y gráficos
            renderGastos(gastos, filtroInput.value); // Esto mostrará el mensaje "No hay gastos"

            // 4. Notificar al usuario
            showToast('Todos tus datos han sido eliminados.', 'success');

        }, { title: 'Eliminar Todos los Datos', confirmText: 'Sí, eliminar todo' });
    }

    // --- Registro del Service Worker ---
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('Service Worker registrado con éxito:', registration);
                })
                .catch(error => {
                    console.log('Error al registrar el Service Worker:', error);
                });
        });
    }
});
