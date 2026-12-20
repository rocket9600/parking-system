const API_BASE = `${window.location.protocol}//${window.location.hostname}${window.location.hostname === 'localhost' ? ':3000' : ''}`;
const TARIFAS_URL = `${API_BASE}/api/tarifas`;

let tarifasActuales = {};

function calcularEjemplo(minutosPrueba, monto, minutosPorUnidad) {
    if (!monto || !minutosPorUnidad || monto <= 0 || minutosPorUnidad <= 0) return null;
    const unidades = Math.ceil(minutosPrueba / minutosPorUnidad);
    return unidades * monto;
}

function actualizarEjemplo(tipo) {
    const monto = parseFloat(document.getElementById(`monto-${tipo}`).value);
    const minutosPorUnidad = parseInt(document.getElementById(`minutos-${tipo}`).value);
    const ejemploEl = document.getElementById(`ejemplo-${tipo}`);
    const costo = calcularEjemplo(45, monto, minutosPorUnidad);
    ejemploEl.textContent = costo === null
        ? 'Completa ambos campos para ver un ejemplo'
        : `Ejemplo: 45 minutos costarían Q${costo.toFixed(2)}`;
}

function mostrarMensaje(texto, tipo) {
    const contenedor = document.getElementById('mensajeTarifas');
    if (!contenedor) return;
    contenedor.textContent = texto;
    contenedor.className = 'mensaje-tarifas ' + (tipo === 'error' ? 'mensaje-error' : 'mensaje-exito');
    contenedor.style.display = 'block';
    setTimeout(() => { contenedor.style.display = 'none'; }, 4000);
}

async function cargarTarifas() {
    try {
        const response = await fetch(TARIFAS_URL);
        if (!response.ok) throw new Error('Error al obtener tarifas');
        const tarifas = await response.json();
        tarifas.forEach(t => {
            tarifasActuales[t.tipo_vehiculo] = { monto: t.monto, minutos_por_unidad: t.minutos_por_unidad };
            const montoInput = document.getElementById(`monto-${t.tipo_vehiculo}`);
            const minutosInput = document.getElementById(`minutos-${t.tipo_vehiculo}`);
            if (montoInput) montoInput.value = t.monto;
            if (minutosInput) minutosInput.value = t.minutos_por_unidad;
            actualizarEjemplo(t.tipo_vehiculo);
        });
    } catch (error) {
        console.error('❌ Error cargando tarifas:', error.message);
        mostrarMensaje('No se pudieron cargar las tarifas actuales.', 'error');
    }
}

async function guardarTarifa(tipo) {
    const monto = parseFloat(document.getElementById(`monto-${tipo}`).value);
    const minutosPorUnidad = parseInt(document.getElementById(`minutos-${tipo}`).value);
    if (isNaN(monto) || monto <= 0) {
        mostrarMensaje('El monto debe ser un número mayor a 0.', 'error');
        return;
    }
    if (isNaN(minutosPorUnidad) || minutosPorUnidad <= 0) {
        mostrarMensaje('Los minutos por unidad deben ser un número entero mayor a 0.', 'error');
        return;
    }
    const anterior = tarifasActuales[tipo];
    if (anterior) {
        const esCambioGrande = monto > anterior.monto * 3 || monto < anterior.monto / 3;
        if (esCambioGrande) {
            const confirmado = confirm(`Vas a cambiar la tarifa de ${tipo} de Q${anterior.monto.toFixed(2)} a Q${monto.toFixed(2)} — es un cambio bastante grande. ¿Confirmas que es correcto?`);
            if (!confirmado) return;
        }
    }
    try {
        const response = await fetch(`${TARIFAS_URL}/${tipo}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ monto, minutos_por_unidad: minutosPorUnidad })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Error al guardar la tarifa');
        tarifasActuales[tipo] = { monto, minutos_por_unidad: minutosPorUnidad };
        mostrarMensaje(`Tarifa de ${tipo === 'auto' ? 'Auto' : 'Moto'} actualizada correctamente.`, 'exito');
    } catch (error) {
        mostrarMensaje('❌ ' + error.message, 'error');
    }
}

document.addEventListener('DOMContentLoaded', function() {
    cargarTarifas();
    ['auto', 'moto'].forEach(tipo => {
        document.getElementById(`monto-${tipo}`).addEventListener('input', () => actualizarEjemplo(tipo));
        document.getElementById(`minutos-${tipo}`).addEventListener('input', () => actualizarEjemplo(tipo));
        document.getElementById(`form-${tipo}`).addEventListener('submit', function(e) {
            e.preventDefault();
            guardarTarifa(tipo);
        });
    });
});






































































































































































































