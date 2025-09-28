/**
 * Muestra un modal de confirmación personalizable.
 * @param {string} message El mensaje o pregunta a mostrar en el modal.
 * @param {function} onConfirm La función a ejecutar si el usuario hace clic en "Confirmar".
 * @param {object} [options] Opciones adicionales.
 * @param {'warning'|'info'|'question'} [options.iconType='warning'] El tipo de icono a mostrar.
 * @param {string} [options.title='Confirmación'] El título del modal.
 * @param {string} [options.confirmText='Confirmar'] El texto del botón de confirmación.
 */
function showConfirmModal(message, onConfirm, options = {}) {
    const { iconType = 'warning', title = 'Confirmación', confirmText = 'Confirmar' } = options;

    // Crear el overlay (fondo oscuro)
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex justify-center items-center modal-fade-in';

    // Crear el contenedor del modal
    const modal = document.createElement('div');
    modal.className = 'bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-sm m-4 modal-scale-in';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'modal-title');

    // Definición de iconos SVG
    const icons = {
        warning: `
            <div class="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900 sm:mx-0 sm:h-10 sm:w-10">
                <svg class="h-6 w-6 text-red-600 dark:text-red-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z" />
                </svg>
            </div>`,
        // Puedes añadir más iconos aquí si los necesitas en el futuro
        info: `...`,
        question: `...`
    };

    const iconHtml = icons[iconType] || '';

    // Contenido del modal
    modal.innerHTML = `
        <div class="sm:flex sm:items-start">
            ${iconHtml}
            <div class="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                <h3 id="modal-title" class="text-lg font-medium leading-6 text-gray-900 dark:text-gray-100">${title}</h3>
                <div class="mt-2">
                    <p class="text-sm text-gray-600 dark:text-gray-300">${message}</p>
                </div>
            </div>
        </div>
        <div class="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
            <button type="button" id="modal-confirm" class="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm">
                ${confirmText}
            </button>
            <button type="button" id="modal-cancel" class="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600 dark:border-gray-600 sm:mt-0 sm:w-auto sm:text-sm">
                Cancelar
            </button>
        </div>
    `;

    const handleKeyDown = (event) => {
        if (event.key === 'Escape') {
            closeModal();
        }
    };

    // Función para cerrar el modal
    const closeModal = () => {
        document.removeEventListener('keydown', handleKeyDown); // Limpiar el listener
        overlay.classList.remove('modal-fade-in');
        overlay.classList.add('modal-fade-out');
        modal.classList.remove('modal-scale-in');
        modal.classList.add('modal-scale-out');
        overlay.addEventListener('animationend', () => {
            if (document.body.contains(overlay)) {
                document.body.removeChild(overlay);
            }
        });
    };

    // Añadir eventos
    modal.querySelector('#modal-confirm').onclick = () => {
        onConfirm();
        closeModal();
    };
    modal.querySelector('#modal-cancel').onclick = closeModal;
    overlay.onclick = (e) => { if (e.target === overlay) closeModal(); };

    document.addEventListener('keydown', handleKeyDown);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    modal.querySelector('#modal-confirm').focus(); // Poner el foco en el botón de confirmar
}

/**
 * Muestra un modal con contenido HTML personalizable, ideal para formularios.
 * @param {object} options
 * @param {string} options.title - El título del modal.
 * @param {HTMLElement} options.contentElement - El elemento HTML que se mostrará como contenido.
 * @param {HTMLElement} options.footerContent - El elemento HTML para el pie de página (botones).
 * @param {function} [options.onClose] - Callback que se ejecuta al cerrar el modal.
 * @returns {function} Una función para cerrar el modal programáticamente.
 */
function showContentModal({ title, contentElement, footerContent, onClose }) {
    // Crear el overlay
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 bg-gray-900 bg-opacity-50 z-40 flex justify-center items-start pt-10 md:items-center modal-fade-in';

    // Crear el contenedor del modal
    const modal = document.createElement('div');
    modal.className = 'bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg m-4 modal-scale-in flex flex-col max-h-[90vh]';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'content-modal-title');

    const handleKeyDown = (event) => {
        if (event.key === 'Escape') {
            closeModal();
        }
    };

    // Función para cerrar el modal
    const closeModal = () => {
        document.removeEventListener('keydown', handleKeyDown); // Limpiar el listener
        overlay.classList.remove('modal-fade-in');
        overlay.classList.add('modal-fade-out');
        modal.classList.remove('modal-scale-in');
        modal.classList.add('modal-scale-out');
        overlay.addEventListener('animationend', () => {
            if (document.body.contains(overlay)) {
                document.body.removeChild(overlay);
            }
            if (onClose) onClose();
        });
    };

    // Contenido del modal
    modal.innerHTML = `
        <div class="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
            <h3 id="content-modal-title" class="text-lg font-medium text-gray-900 dark:text-gray-100">${title}</h3>
            <button type="button" class="text-gray-400 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm p-1.5 ml-auto inline-flex items-center dark:hover:bg-gray-600 dark:hover:text-white">
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"></path></svg>
                <span class="sr-only">Cerrar modal</span>
            </button>
        </div>
        <div class="p-6 overflow-y-auto"></div>
        <div class="flex items-center p-4 border-t border-gray-200 dark:border-gray-700 rounded-b"></div>
    `;

    modal.querySelector('.overflow-y-auto').appendChild(contentElement);
    modal.querySelector('.rounded-b').appendChild(footerContent);
    modal.querySelector('button').onclick = closeModal;
    overlay.onclick = (e) => { if (e.target === overlay) closeModal(); };

    document.addEventListener('keydown', handleKeyDown);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    return closeModal;
}