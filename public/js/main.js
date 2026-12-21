// ============================================================
// MAIN.JS - CONECTADO A LA API REAL CON CRONÓMETRO EN VIVO
// ============================================================

const API_BASE = `${window.location.protocol}//${window.location.hostname}${window.location.hostname === 'localhost' ? ':3000' : ''}`;
const API_URL = `${API_BASE}/api/sessions`;
const TARIFAS_URL = `${API_BASE}/api/tarifas`;
const SETTINGS_URL = `${API_BASE}/api/settings`;

let sesionesGlobales = [];
let tarifasGlobales = {};
let settingsGlobales = {};

const TARIFAS_RESPALDO = {
    auto: { monto: 5.00, minutos_por_unidad: 30 },
    moto: { monto: 5.00, minutos_por_unidad: 60 }
};
const SETTINGS_RESPALDO = { capacidad_total: 50, minutos_limite_cancelacion: 10 };

function abrirFormularioIngreso() {
    const form = document.getElementById('formIngreso');
    form.reset();
    document.getElementById('modalIngreso').style.display = 'block';
}

function abrirFormularioSalida() {
    const form = document.getElementById('formSalida');
    form.reset();
    delete form.dataset.sessionId;
    document.getElementById('resultadoSalida').style.display = 'none';
    document.getElementById('modalSalida').style.display = 'block';
}

function cerrarModal(id) {
    document.getElementById(id).style.display = 'none';
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
}

async function cargarTarifas() {
    try {
        const response = await fetch(TARIFAS_URL);
        if (!response.ok) throw new Error('Error al obtener tarifas');
        const tarifas = await response.json();
        tarifasGlobales = {};
        tarifas.forEach(t => {
            tarifasGlobales[t.tipo_vehiculo] = { monto: t.monto, minutos_por_unidad: t.minutos_por_unidad };
        });
    } catch (error) {
        console.error('❌ Error cargando tarifas, usando valores de respaldo:', error.message);
        tarifasGlobales = TARIFAS_RESPALDO;
    }
}

async function cargarSettings() {
    try {
        const response = await fetch(SETTINGS_URL);
        if (!response.ok) throw new Error('Error al obtener la configuración');
        settingsGlobales = await response.json();
    } catch (error) {
        console.error('❌ Error cargando configuración, usando valores de respaldo:', error.message);
        settingsGlobales = SETTINGS_RESPALDO;
    }
}

function getLimiteCancelacion() {
    const limite = Number(settingsGlobales.minutos_limite_cancelacion);
    return Number.isFinite(limite) && limite > 0 ? limite : SETTINGS_RESPALDO.minutos_limite_cancelacion;
}

async function cargarSesionesActivas() {
    try {
        const response = await fetch(`${API_URL}/active`);
        if (!response.ok) throw new Error('Error al obtener sesiones activas');
        const sesiones = await response.json();
        sesionesGlobales = sesiones;
        renderizarTablaActivos(sesionesGlobales);
        actualizarTarjetas(sesionesGlobales);
        cargarActividadReciente(sesionesGlobales);
        actualizarEstados(sesionesGlobales);
        actualizarResumenHoy();
    } catch (error) {
        console.error('❌ Error cargando sesiones:', error.message);
    }
}

async function actualizarResumenHoy() {
    const ingresosHoy = document.getElementById('ingresosHoyNumero');
    const clientesHoy = document.getElementById('clientesHoyNumero');
    try {
        const response = await fetch(`${API_URL}/resumen-hoy`);
        if (!response.ok) throw new Error('Error al obtener el resumen del día');
        const resumen = await response.json();
        if (ingresosHoy) ingresosHoy.textContent = `Q${resumen.ingresos.toFixed(2)}`;
        if (clientesHoy) clientesHoy.textContent = resumen.clientes;
    } catch (error) {
        console.error('❌ Error cargando resumen del día:', error.message);
    }
}

function calcularCosto(minutos, placa) {
    if (minutos <= 0) return 0;
    const placaStr = placa ? String(placa).trim().toUpperCase() : '';
    const tipoVehiculo = placaStr.startsWith('M') ? 'moto' : 'auto';
    const tarifa = tarifasGlobales[tipoVehiculo] || TARIFAS_RESPALDO[tipoVehiculo];
    const unidades = Math.ceil(minutos / tarifa.minutos_por_unidad);
    return unidades * tarifa.monto;
}

function renderizarTablaActivos(sesiones) {
    const tbody = document.querySelector('#tablaActivos tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (sesiones.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#888;">No hay vehículos activos</td></tr>`;
        return;
    }
    const sesionesOrdenadas = [...sesiones].sort((a, b) => new Date(b.entry_time) - new Date(a.entry_time));
    sesionesOrdenadas.forEach(sesion => {
        const tr = document.createElement('tr');
        tr.dataset.sessionId = sesion.id;
        const entrada = new Date(sesion.entry_time + 'Z');
        const diffMs = Date.now() - entrada.getTime();
        const totalSegundos = Math.floor(diffMs / 1000);
        const horas = Math.floor(totalSegundos / 3600);
        const minutos = Math.floor((totalSegundos % 3600) / 60);
        const segundos = totalSegundos % 60;
        const segStr = segundos.toString().padStart(2, '0');
        const tiempoStr = `${horas}h ${minutos}m ${segStr}s`;
        const minutosTotales = Math.floor(diffMs / 60000);
        const total = calcularCosto(minutosTotales, sesion.plate);
        const horaEntradaStr = entrada.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
        if (horas >= 1) tr.classList.add('tr-exceeded-hour');
        tr.innerHTML = `
            <td>${escaparHTML(sesion.plate)}</td>
            <td>${horaEntradaStr}</td>
            <td class="celda-tiempo">${tiempoStr}</td>
            <td class="celda-total">Q${total.toFixed(2)}</td>
        `;
        tbody.appendChild(tr);
    });
}

function actualizarCronometroTabla() {
    const filas = document.querySelectorAll('#tablaActivos tbody tr[data-session-id]');
    filas.forEach(tr => {
        const sesion = sesionesGlobales.find(s => String(s.id) === tr.dataset.sessionId);
        if (!sesion) return;
        const entrada = new Date(sesion.entry_time + 'Z');
        const diffMs = Date.now() - entrada.getTime();
        const totalSegundos = Math.floor(diffMs / 1000);
        const horas = Math.floor(totalSegundos / 3600);
        const minutos = Math.floor((totalSegundos % 3600) / 60);
        const segundos = totalSegundos % 60;
        const segStr = segundos.toString().padStart(2, '0');
        const minutosTotales = Math.floor(diffMs / 60000);
        const total = calcularCosto(minutosTotales, sesion.plate);
        const celdaTiempo = tr.querySelector('.celda-tiempo');
        const celdaTotal = tr.querySelector('.celda-total');
        if (celdaTiempo) celdaTiempo.textContent = `${horas}h ${minutos}m ${segStr}s`;
        if (celdaTotal) celdaTotal.textContent = `Q${total.toFixed(2)}`;
        tr.classList.toggle('tr-exceeded-hour', horas >= 1);
    });
}

function actualizarTarjetas(sesiones) {
    const totalActivos = document.getElementById('ticketsActivosNumero');
    const ocupacion = document.getElementById('ocupacionNumero');
    const capacidadTotal = Number(settingsGlobales.capacidad_total) || SETTINGS_RESPALDO.capacidad_total;
    if (totalActivos) totalActivos.textContent = sesiones.length;
    if (ocupacion) ocupacion.textContent = `${Math.round((sesiones.length / capacidadTotal) * 100)}%`;
}

function cargarActividadReciente(sesiones) {
    const contenedor = document.getElementById('actividadRecienteLista');
    if (!contenedor) return;
    if (sesiones.length === 0) {
        contenedor.innerHTML = `<div style="text-align:center; color:#888; padding:20px;">No hay actividad reciente</div>`;
        return;
    }
    const ultimas = [...sesiones].sort((a, b) => new Date(b.entry_time) - new Date(a.entry_time)).slice(0, 5);
    contenedor.innerHTML = '';
    ultimas.forEach(sesion => {
        const entrada = new Date(sesion.entry_time + 'Z');
        const minutos = Math.floor((Date.now() - entrada.getTime()) / 60000);
        const costo = calcularCosto(minutos, sesion.plate);
        const div = document.createElement('div');
        div.className = 'actividad-item';
        div.innerHTML = `
            <span>🚗 Entrada de vehículo ${escaparHTML(sesion.plate)}</span>
            <span style="color:#888; font-size:0.9em;">${entrada.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
            <span style="color:green;">+Q${costo.toFixed(2)}</span>
        `;
        contenedor.appendChild(div);
    });
}

function actualizarEstados(sesiones) {
    const activos = document.getElementById('estadoActivosNumero');
    if (activos) activos.textContent = sesiones.length;
}

document.getElementById('formIngreso').addEventListener('submit', async function(e) {
    e.preventDefault();
    const placa = document.getElementById('placaIngreso').value.trim();
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plate: placa })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Error al registrar ingreso');
        cerrarModal('modalIngreso');
        document.getElementById('formIngreso').reset();
        // Mostrar el número de ticket asignado en grande
        document.getElementById('ticketAsignadoNumero').textContent = data.ticket_number;
        document.getElementById('ticketAsignadoPlaca').textContent = `Placa: ${data.plate}`;
        document.getElementById('modalTicket').style.display = 'block';
        await cargarSesionesActivas();
    } catch (error) {
        alert('❌ ' + error.message);
    }
});

document.getElementById('formSalida').addEventListener('submit', async function(e) {
    e.preventDefault();
    const busqueda = document.getElementById('busquedaSalida').value.trim();
    try {
        const response = await fetch(`${API_URL}/active`);
        const activos = await response.json();
        const sesion = activos.find(s =>
            s.plate.toLowerCase() === busqueda.toLowerCase() ||
            s.ticket_number.toLowerCase() === busqueda.toLowerCase()
        );
        if (!sesion) {
            alert('❌ Vehículo no encontrado o ya salió.');
            return;
        }
        const entrada = new Date(sesion.entry_time + 'Z');
        const minutosExactos = (Date.now() - entrada.getTime()) / 60000;
        const minutos = Math.floor(minutosExactos);
        const horas = Math.floor(minutos / 60);
        const mins = minutos % 60;
        const total = calcularCosto(minutos, sesion.plate);
        document.getElementById('resultadoSalida').style.display = 'block';
        document.getElementById('resPlaca').textContent = sesion.plate;
        document.getElementById('resEntrada').textContent = entrada.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
        document.getElementById('resTiempo').textContent = `${horas}h ${mins}m`;
        document.getElementById('resTotal').textContent = `Q${total.toFixed(2)}`;
        document.getElementById('formSalida').dataset.sessionId = sesion.id;
        const limite = getLimiteCancelacion();
        const restantes = limite - minutosExactos;
        const puedeCancelar = restantes >= 0;
        const textoRestante = restantes < 1 ? 'menos de 1 min' : `${Math.floor(restantes)} min`;
        document.getElementById('btnCancelarEntrada').style.display = puedeCancelar ? '' : 'none';
        document.getElementById('avisoCancelacion').textContent = puedeCancelar
            ? `Quedan ${textoRestante} para poder cancelar sin cobro.`
            : `Ya pasó el límite de ${limite} min para cancelar sin cobro.`;
    } catch (error) {
        alert('❌ ' + error.message);
    }
});

async function confirmarPago() {
    const sessionId = document.getElementById('formSalida').dataset.sessionId;
    if (!sessionId) return;
    try {
        const response = await fetch(`${API_URL}/${sessionId}/exit`, { method: 'PUT' });
        if (!response.ok) throw new Error('Error al registrar salida');
        alert('✅ Salida confirmada. Vehículo liberado.');
        cerrarModal('modalSalida');
        document.getElementById('formSalida').reset();
        document.getElementById('resultadoSalida').style.display = 'none';
        await cargarSesionesActivas();
    } catch (error) {
        alert('❌ ' + error.message);
    }
}

async function cancelarEntrada() {
    const sessionId = document.getElementById('formSalida').dataset.sessionId;
    if (!sessionId) return;
    const placa = document.getElementById('resPlaca').textContent;
    const confirmado = confirm(`¿Cancelar la entrada de ${placa}? No se le cobrará nada.`);
    if (!confirmado) return;
    try {
        const response = await fetch(`${API_URL}/${sessionId}/cancel`, { method: 'PUT' });
        const data = await response.json();
        if (!response.ok) {
            if (response.status === 403) {
                document.getElementById('btnCancelarEntrada').style.display = 'none';
                document.getElementById('avisoCancelacion').textContent = 'Ya pasó el límite para cancelar sin cobro.';
            }
            throw new Error(data.error || 'Error al cancelar la entrada');
        }
        alert('✅ Entrada cancelada. No se cobró nada.');
        cerrarModal('modalSalida');
        document.getElementById('formSalida').reset();
        document.getElementById('resultadoSalida').style.display = 'none';
        await cargarSesionesActivas();
    } catch (error) {
        alert('❌ ' + error.message);
    }
}

document.addEventListener('DOMContentLoaded', async function() {
    await Promise.all([cargarTarifas(), cargarSettings()]);
    cargarSesionesActivas();
    setInterval(() => {
        if (sesionesGlobales.length > 0) {
            actualizarCronometroTabla();
        }
    }, 1000);
    setInterval(() => {
        cargarSesionesActivas();
    }, 15000);
});



































































































