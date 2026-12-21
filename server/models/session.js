// server/models/session.js
const db = require('./database.js');

const calcularCosto = (entryTime, exitTime, plate) => {
    const inicio = new Date(entryTime + 'Z');
    const fin = new Date(exitTime + 'Z');
    const minutos = Math.floor((fin.getTime() - inicio.getTime()) / 60000);
    if (minutos <= 0) return 0;

    const esMoto = String(plate).trim().toUpperCase().startsWith('M');
    const tipoVehiculo = esMoto ? 'moto' : 'auto';

    const tarifa = db.prepare('SELECT monto, minutos_por_unidad FROM tarifas WHERE tipo_vehiculo = ?').get(tipoVehiculo);

    const monto = tarifa ? tarifa.monto : 5.00;
    const minutosPorUnidad = tarifa ? tarifa.minutos_por_unidad : (esMoto ? 60 : 30);

    return Math.ceil(minutos / minutosPorUnidad) * monto;
};

const getLimiteCancelacion = () => {
    const fila = db.prepare("SELECT valor FROM settings WHERE clave = 'minutos_limite_cancelacion'").get();
    const limite = fila ? Number(fila.valor) : NaN;
    return Number.isFinite(limite) && limite > 0 ? limite : 10;
};

// Crear una nueva sesión (entrada). El número de ticket lo asigna el servidor automáticamente.
const createSession = (plate) => {
    const siguienteRow = db.prepare("SELECT valor FROM settings WHERE clave = 'ticket_siguiente'").get();
    const maximoRow = db.prepare("SELECT valor FROM settings WHERE clave = 'ticket_maximo'").get();

    const maximo = maximoRow && parseInt(maximoRow.valor) > 0 ? parseInt(maximoRow.valor) : 10000;
    let candidato = siguienteRow ? parseInt(siguienteRow.valor) : 1;
    if (!Number.isInteger(candidato) || candidato < 1 || candidato > maximo) candidato = 1;

    // Números ya ocupados por vehículos activos (para no repetir al dar la vuelta en el máximo)
    const activos = db.prepare("SELECT ticket_number FROM sessions WHERE status = 'active'").all();
    const ocupados = new Set(activos.map(s => String(s.ticket_number)));

    let intentos = 0;
    while (ocupados.has(String(candidato)) && intentos < maximo) {
        candidato = candidato >= maximo ? 1 : candidato + 1;
        intentos++;
    }

    const ticket_number = String(candidato);
    const result = db.prepare('INSERT INTO sessions (ticket_number, plate) VALUES (?, ?)').run(ticket_number, plate);

    const siguiente = candidato >= maximo ? 1 : candidato + 1;
    db.prepare("UPDATE settings SET valor = ? WHERE clave = 'ticket_siguiente'").run(String(siguiente));

    return { id: result.lastInsertRowid, ticket_number, plate };
};

const getActiveSessions = () => {
    const sql = `SELECT * FROM sessions WHERE status = 'active'`;
    return db.prepare(sql).all();
};

const getAllSessions = (desde, hasta) => {
    let sql = 'SELECT * FROM sessions WHERE 1=1';
    const params = [];
    if (desde) { sql += " AND date(entry_time, '-6 hours') >= ?"; params.push(desde); }
    if (hasta) { sql += " AND date(entry_time, '-6 hours') <= ?"; params.push(hasta); }
    sql += ' ORDER BY entry_time DESC';
    return db.prepare(sql).all(...params);
};

const getResumenHoy = () => {
    const ingresosRow = db.prepare(`
        SELECT COALESCE(SUM(monto_cobrado), 0) AS total
        FROM sessions
        WHERE monto_cobrado IS NOT NULL
          AND date(exit_time, '-6 hours') = date('now', '-6 hours')
    `).get();
    const clientesRow = db.prepare(`
        SELECT COUNT(*) AS total
        FROM sessions
        WHERE date(entry_time, '-6 hours') = date('now', '-6 hours')
          AND status != 'cancelled'
    `).get();
    return { ingresos: ingresosRow.total, clientes: clientesRow.total };
};

const getSessionById = (id) => {
    const sql = `SELECT * FROM sessions WHERE id = ?`;
    return db.prepare(sql).get(id);
};

const exitSession = (id) => {
    const sesion = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
    if (!sesion) return { id, changes: 0 };
    if (sesion.status === 'exited' || sesion.status === 'cancelled') return { id, changes: 0 };
    const exitTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const monto = calcularCosto(sesion.entry_time, exitTime, sesion.plate);
    const sql = `UPDATE sessions SET exit_time = ?, status = 'exited', monto_cobrado = ? WHERE id = ?`;
    const result = db.prepare(sql).run(exitTime, monto, id);
    return { id, changes: result.changes, monto_cobrado: monto };
};

const cancelSession = (id) => {
    const sesion = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
    if (!sesion) return { id, ok: false, motivo: 'no_encontrada' };
    if (sesion.status !== 'active') return { id, ok: false, motivo: 'no_activa' };
    const limite = getLimiteCancelacion();
    const minutosTranscurridos = (Date.now() - new Date(sesion.entry_time + 'Z').getTime()) / 60000;
    if (!(minutosTranscurridos <= limite)) {
        return { id, ok: false, motivo: 'fuera_de_limite', limite };
    }
    const exitTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const sql = `UPDATE sessions SET status = 'cancelled', exit_time = ?, monto_cobrado = 0 WHERE id = ? AND status = 'active'`;
    const result = db.prepare(sql).run(exitTime, id);
    if (result.changes === 0) return { id, ok: false, motivo: 'no_activa' };
    return { id, ok: true };
};

const paySession = (id) => {
    const sesion = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
    if (!sesion) return { id, changes: 0 };
    if (sesion.status === 'cancelled') return { id, changes: 0 };
    const exitTime = sesion.exit_time || new Date().toISOString().slice(0, 19).replace('T', ' ');
    const monto = sesion.monto_cobrado != null ? sesion.monto_cobrado : calcularCosto(sesion.entry_time, exitTime, sesion.plate);
    const sql = `UPDATE sessions SET status = 'paid', monto_cobrado = ? WHERE id = ?`;
    const result = db.prepare(sql).run(monto, id);
    return { id, changes: result.changes };
};

module.exports = {
    createSession,
    getActiveSessions,
    getAllSessions,
    getResumenHoy,
    getSessionById,
    exitSession,
    cancelSession,
    paySession
};




























































































