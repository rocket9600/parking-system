const API_BASE = `${window.location.protocol}//${window.location.hostname}${window.location.hostname === 'localhost' ? ':3000' : ''}`;
const SETTINGS_URL = `${API_BASE}/api/settings`;

function mostrarMensaje(texto, tipo) {
    const contenedor = document.getElementById('mensajeConfig');
    if (!contenedor) return;
    contenedor.textContent = texto;
    contenedor.className = 'mensaje-tarifas ' + (tipo === 'error' ? 'mensaje-error' : 'mensaje-exito');
    contenedor.style.display = 'block';
    setTimeout(() => { contenedor.style.display = 'none'; }, 4000);
}

async function cargarConfiguracion() {
    try {
        const response = await fetch(SETTINGS_URL);
        if (!response.ok) throw new Error('Error al obtener la configuración');
        const settings = await response.json();

        const capacidadInput = document.getElementById('capacidad-total');
        if (capacidadInput && settings.capacidad_total !== undefined) {
            capacidadInput.value = settings.capacidad_total;
        }
        const limiteInput = document.getElementById('minutos-limite-cancelacion');
        if (limiteInput && settings.minutos_limite_cancelacion !== undefined) {
            limiteInput.value = settings.minutos_limite_cancelacion;
        }
        const ticketMaxInput = document.getElementById('ticket-maximo');
        if (ticketMaxInput && settings.ticket_maximo !== undefined) {
            ticketMaxInput.value = settings.ticket_maximo;
        }
    } catch (error) {
        console.error('❌ Error cargando configuración:', error.message);
        mostrarMensaje('No se pudo cargar la configuración actual.', 'error');
    }
}

async function guardarSetting(clave, valor) {
    try {
        const response = await fetch(`${SETTINGS_URL}/${clave}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ valor })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Error al guardar');
        mostrarMensaje('Configuración guardada correctamente.', 'exito');
    } catch (error) {
        mostrarMensaje('❌ ' + error.message, 'error');
    }
}

document.getElementById('form-capacidad').addEventListener('submit', function(e) {
    e.preventDefault();
    const valor = parseInt(document.getElementById('capacidad-total').value);
    if (isNaN(valor) || valor <= 0) {
        mostrarMensaje('La capacidad debe ser un número entero mayor a 0.', 'error');
        return;
    }
    guardarSetting('capacidad_total', valor);
});

document.getElementById('form-cancelacion').addEventListener('submit', function(e) {
    e.preventDefault();
    const valor = parseInt(document.getElementById('minutos-limite-cancelacion').value);
    if (isNaN(valor) || valor <= 0) {
        mostrarMensaje('El límite debe ser un número entero mayor a 0.', 'error');
        return;
    }
    guardarSetting('minutos_limite_cancelacion', valor);
});

document.getElementById('form-ticket-maximo').addEventListener('submit', function(e) {
    e.preventDefault();
    const valor = parseInt(document.getElementById('ticket-maximo').value);
    if (isNaN(valor) || valor <= 0) {
        mostrarMensaje('El número máximo debe ser un entero mayor a 0.', 'error');
        return;
    }
    guardarSetting('ticket_maximo', valor);
});

document.addEventListener('DOMContentLoaded', cargarConfiguracion);





































































































































































































