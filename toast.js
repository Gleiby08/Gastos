/**
 * Muestra una notificación (toast) en la pantalla.
 * @param {string} message El mensaje a mostrar.
 * @param {('success'|'error'|'info')} type El tipo de notificación, que determina el color.
 * @param {number} duration La duración en milisegundos antes de que desaparezca. 0 para hacerlo permanente hasta cierre manual.
 */
function showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) {
        console.error('El contenedor de toasts no se encontró en el DOM.');
        // Como fallback, usamos un alert si el contenedor no existe.
        alert(message);
        return;
    }

    const toast = document.createElement('div');

    // Clases base de Tailwind CSS
    toast.className = 'flex items-center w-full max-w-xs p-4 space-x-3 rounded-lg shadow dark:bg-gray-800 transition-all duration-300 transform translate-x-full opacity-0';
    toast.setAttribute('role', 'alert');

    // Definición de iconos y colores por tipo
    const toastTypes = {
        success: {
            icon: `
                <div class="inline-flex items-center justify-center flex-shrink-0 w-8 h-8 text-green-500 bg-green-100 rounded-lg dark:bg-green-800 dark:text-green-200">
                    <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>
                </div>`,
            classes: 'text-gray-500 bg-white dark:text-gray-400 dark:bg-gray-800'
        },
        error: {
            icon: `
                <div class="inline-flex items-center justify-center flex-shrink-0 w-8 h-8 text-red-500 bg-red-100 rounded-lg dark:bg-red-800 dark:text-red-200">
                    <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"></path></svg>
                </div>`,
            classes: 'text-gray-500 bg-white dark:text-gray-400 dark:bg-gray-800'
        },
        info: {
            icon: `
                <div class="inline-flex items-center justify-center flex-shrink-0 w-8 h-8 text-blue-500 bg-blue-100 rounded-lg dark:bg-blue-800 dark:text-blue-200">
                    <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"></path></svg>
                </div>`,
            classes: 'text-gray-500 bg-white dark:text-gray-400 dark:bg-gray-800'
        }
    };

    const toastConfig = toastTypes[type] || toastTypes.info;

    // Aplicar clases de color y estructura
    toast.classList.add(...toastConfig.classes.split(' '));
    toast.innerHTML = `
        ${toastConfig.icon}
        <div class="text-sm font-normal">${message}</div>
        <button type="button" class="ml-auto -mx-1.5 -my-1.5 bg-white text-gray-400 hover:text-gray-900 rounded-lg focus:ring-2 focus:ring-gray-300 p-1.5 hover:bg-gray-100 inline-flex h-8 w-8 dark:text-gray-500 dark:hover:text-white dark:bg-gray-800 dark:hover:bg-gray-700" aria-label="Cerrar">
            <span class="sr-only">Cerrar</span>
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"></path></svg>
        </button>
    `;

    container.appendChild(toast);

    let timeoutId;

    // Función para cerrar el toast
    const closeToast = () => {
        // Evita que el temporizador se ejecute si ya se cerró manualmente
        if (timeoutId) clearTimeout(timeoutId);
        
        toast.classList.add('opacity-0');
        toast.addEventListener('transitionend', () => toast.remove());
    };

    // Añadir evento al botón de cerrar
    toast.querySelector('button').addEventListener('click', closeToast);

    // Animación de entrada
    setTimeout(() => {
        toast.classList.remove('translate-x-full', 'opacity-0');
    }, 10); // Pequeño retraso para que la transición CSS se aplique

    // Desaparecer después de la duración especificada, si la duración no es 0
    if (duration > 0) {
        timeoutId = setTimeout(closeToast, duration);
    }
}