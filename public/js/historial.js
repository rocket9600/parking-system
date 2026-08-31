// ============================================================
// HISTORIAL.JS - Lista completa de sesiones, con filtro de fechas
// ============================================================

const API_URL = `${window.location.protocol}//${window.location.hostname}${window.location.hostname === 'localhost' ? ':3000' : ''}/api/sessions`;

const ESTADOS_LEGIBLES = {
    active: 'Activo',
    paid: 'Pagado',
    exited: 'Finalizado'
};

const ESTADOS_CLASE = {
    active: 'badge-activo',
    paid: 'badge-pagado',
    exited: 'badge-finalizado'
};

function formatearFechaHora(fechaStr) {
    if (!fechaStr) return '—';
    const fecha = new Date(fechaStr + 'Z');
    return fecha.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
}

function calcularDuracion(entryTime, exitTime) {
    const inicio = new Date(entryTime + 'Z');
    const fin = exitTime ? new Date(exitTime + 'Z') : new Date();
    const totalMinutos = Math.floor((fin.getTime() - inicio.getTime()) / 60000);
    const horas = Math.floor(totalMinutos / 60);
    const mins = totalMinutos % 60;
    return `${horas}h ${mins}m`;
}

async function cargarHistorial(desde, hasta) {
    const tbody = document.querySelector('#tablaHistorial tbody');
    if (!tbody) return;

    try {
        let url = API_URL;
        const params = new URLSearchParams();
        if (desde) params.append('desde', desde);
        if (hasta) params.append('hasta', hasta);
        if (params.toString()) url += `?${params.toString()}`;

        const response = await fetch(url);
        if (!response.ok) throw new Error('Error al obtener el historial');
        const sesiones = await response.json();

        tbody.innerHTML = '';

        if (sesiones.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center; color:#888;">
                        No hay sesiones en este rango de fechas
                    </td>
                </tr>
            `;
            return;
        }

        sesiones.forEach(sesion => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${escaparHTML(sesion.plate)}</td>
                <td>${escaparHTML(sesion.ticket_number)}</td>
                <td>${formatearFechaHora(sesion.entry_time)}</td>
                <td>${formatearFechaHora(sesion.exit_time)}</td>
                <td><span class="badge-estado ${ESTADOS_CLASE[sesion.status] || ''}">${ESTADOS_LEGIBLES[sesion.status] || sesion.status}</span></td>
                <td>${calcularDuracion(sesion.entry_time, sesion.exit_time)}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        console.error('❌ Error cargando historial:', error.message);
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center; color:#b30000;">
                    No se pudo cargar el historial
                </td>
            </tr>
        `;
    }
}

document.getElementById('formFiltro').addEventListener('submit', function(e) {
    e.preventDefault();
    const desde = document.getElementById('filtroDesde').value;
    const hasta = document.getElementById('filtroHasta').value;
    cargarHistorial(desde, hasta);
});

document.getElementById('btnLimpiarFiltro').addEventListener('click', function() {
    document.getElementById('filtroDesde').value = '';
    document.getElementById('filtroHasta').value = '';
    cargarHistorial();
});

document.addEventListener('DOMContentLoaded', function() {
    cargarHistorial();
});






























































































































































































