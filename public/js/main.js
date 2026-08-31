// ============================================================
// MAIN.JS - CONECTADO A LA API REAL CON CRONÓMETRO EN VIVO
// ============================================================

// Detecta automáticamente si estás en la PC (localhost) o en el teléfono (túnel)
const API_URL = `${window.location.protocol}//${window.location.hostname}${window.location.hostname === 'localhost' ? ':3000' : ''}/api/sessions`;

// Variable global para guardar los datos actuales
let sesionesGlobales = [];

// Capacidad total del parqueo (usada para calcular el % de ocupación)
const CAPACIDAD_TOTAL = 50;

// -------- MODALES --------
function abrirFormularioIngreso() {
    document.getElementById('modalIngreso').style.display = 'block';
}

function abrirFormularioSalida() {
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

// -------- CARGAR DATOS DESDE LA API (Sincronización) --------
async function cargarSesionesActivas() {
    try {
        const response = await fetch(`${API_URL}/active`);
        if (!response.ok) throw new Error('Error al obtener sesiones activas');
        const sesiones = await response.json();
        
        // Guardamos en la variable global para el cronómetro
        sesionesGlobales = sesiones;
        
        renderizarTablaActivos(sesionesGlobales);
        actualizarTarjetas(sesionesGlobales);
        cargarActividadReciente(sesionesGlobales);
        actualizarEstados(sesionesGlobales);
    } catch (error) {
        console.error('❌ Error cargando sesiones:', error.message);
    }
}

// -------- NUEVO CÁLCULO DE TARIFA (Auto vs Moto) - CORREGIDO --------
function calcularCosto(minutos, placa) {
    if (minutos <= 0) return 0;

    // IMPORTANTE: Convertir a string y limpiar para evitar errores si llega undefined
    const placaStr = placa ? String(placa).trim().toUpperCase() : '';
    
    // Detectar si es motocicleta (empieza con M)
    const esMoto = placaStr.startsWith('M');

    if (esMoto) {
        // Tarifa Moto: Q5.00 por cada 60 minutos (hora) o fracción
        const unidadesHora = Math.ceil(minutos / 60);
        return unidadesHora * 5.00;
    } else {
        // Tarifa Auto: Q5.00 por cada 30 minutos (fracción de media hora)
        const unidadesMediaHora = Math.ceil(minutos / 30);
        return unidadesMediaHora * 5.00;
    }
}

// -------- RENDERIZAR TABLA (Reconstrucción completa: solo cuando cambia la lista de autos) --------
function renderizarTablaActivos(sesiones) {
    const tbody = document.querySelector('#tablaActivos tbody');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (sesiones.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align:center; color:#888;">
                    No hay vehículos activos
                </td>
            </tr>
        `;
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

        if (horas >= 1) {
            tr.classList.add('tr-exceeded-hour');
        }

        tr.innerHTML = `
            <td>${escaparHTML(sesion.plate)}</td>
            <td>${horaEntradaStr}</td>
            <td class="celda-tiempo">${tiempoStr}</td>
            <td class="celda-total">Q${total.toFixed(2)}</td>
        `;
        tbody.appendChild(tr);
    });
}

// -------- ACTUALIZAR SOLO EL CRONÓMETRO (cada 1s, sin reconstruir toda la tabla) --------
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

// -------- ACTUALIZAR TARJETAS --------
function actualizarTarjetas(sesiones) {
    const totalActivos = document.getElementById('ticketsActivosNumero');
    const ingresosHoy = document.getElementById('ingresosHoyNumero');
    const clientesHoy = document.getElementById('clientesHoyNumero');
    const ocupacion = document.getElementById('ocupacionNumero');

    if (totalActivos) totalActivos.textContent = sesiones.length;

    let ingresos = 0;
    let clientes = 0;
    const hoy = new Date().toDateString();

    sesiones.forEach(sesion => {
        const entrada = new Date(sesion.entry_time + 'Z');
        if (entrada.toDateString() === hoy) {
            clientes++;
            const minutos = Math.floor((Date.now() - entrada.getTime()) / 60000);
            ingresos += calcularCosto(minutos, sesion.plate);
        }
    });

    if (ingresosHoy) ingresosHoy.textContent = `Q${ingresos.toFixed(2)}`;
    if (clientesHoy) clientesHoy.textContent = clientes;
    if (ocupacion) ocupacion.textContent = `${Math.round((sesiones.length / CAPACIDAD_TOTAL) * 100)}%`;
}

// -------- ACTIVIDAD RECIENTE (con detección de Moto y costo real) --------
function cargarActividadReciente(sesiones) {
    const contenedor = document.getElementById('actividadRecienteLista');
    if (!contenedor) return;

    if (sesiones.length === 0) {
        contenedor.innerHTML = `
            <div style="text-align:center; color:#888; padding:20px;">
                No hay actividad reciente
            </div>
        `;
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

// -------- ESTADOS (Tickets por Estado) --------
function actualizarEstados(sesiones) {
    const activos = document.getElementById('estadoActivosNumero');
    if (activos) activos.textContent = sesiones.length;
}

// -------- FORMULARIO DE INGRESO --------
document.getElementById('formIngreso').addEventListener('submit', async function(e) {
    e.preventDefault();
    const placa = document.getElementById('placaIngreso').value.trim();
    const ticket = document.getElementById('ticketIngreso').value.trim();

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticket_number: ticket, plate: placa })
        });
        if (!response.ok) throw new Error('Error al registrar ingreso');
        
        alert('✅ Vehículo registrado correctamente');
        cerrarModal('modalIngreso');
        document.getElementById('formIngreso').reset();
        await cargarSesionesActivas();
    } catch (error) {
        alert('❌ ' + error.message);
    }
});

// -------- FORMULARIO DE SALIDA --------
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
        const minutos = Math.floor((Date.now() - entrada.getTime()) / 60000);
        const horas = Math.floor(minutos / 60);
        const mins = minutos % 60;
        const total = calcularCosto(minutos, sesion.plate);

        document.getElementById('resultadoSalida').style.display = 'block';
        document.getElementById('resPlaca').textContent = sesion.plate;
        document.getElementById('resEntrada').textContent = entrada.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
        document.getElementById('resTiempo').textContent = `${horas}h ${mins}m`;
        document.getElementById('resTotal').textContent = `Q${total.toFixed(2)}`;
        document.getElementById('formSalida').dataset.sessionId = sesion.id;
    } catch (error) {
        alert('❌ ' + error.message);
    }
});

// -------- CONFIRMAR SALIDA --------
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

// -------- INICIALIZAR Y CRONÓMETRO EN VIVO --------
document.addEventListener('DOMContentLoaded', function() {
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







































































































