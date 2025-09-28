document.addEventListener('DOMContentLoaded', () => {
    // --- Lógica del Indicador Offline ---
    const offlineIndicator = document.getElementById('offline-indicator');

    function updateOnlineStatus() {
        if (navigator.onLine) {
            offlineIndicator.classList.remove('show');
        } else {
            // Usamos un pequeño retraso para que el mensaje no aparezca en micro-cortes.
            setTimeout(() => {
                if (!navigator.onLine) {
                    offlineIndicator.classList.add('show');
                }
            }, 1000);
        }
    }

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    updateOnlineStatus(); // Comprobar el estado al cargar la página
});