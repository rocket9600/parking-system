// server/models/session.js
const db = require('./database.js');

// Crear una nueva sesión (entrada)
const createSession = (ticket_number, plate) => {
    const sql = `INSERT INTO sessions (ticket_number, plate) VALUES (?, ?)`;
    const result = db.prepare(sql).run(ticket_number, plate);
    return { id: result.lastInsertRowid, ticket_number, plate };
};

// Obtener todas las sesiones activas
const getActiveSessions = () => {
    const sql = `SELECT * FROM sessions WHERE status = 'active'`;
    return db.prepare(sql).all();
};

// Obtener sesiones, con filtro opcional por rango de fechas (formato YYYY-MM-DD)
const getAllSessions = (desde, hasta) => {
    let sql = 'SELECT * FROM sessions WHERE 1=1';
    const params = [];

    if (desde) {
        sql += " AND date(entry_time, '-6 hours') >= ?";
        params.push(desde);
    }
    if (hasta) {
        sql += " AND date(entry_time, '-6 hours') <= ?";
        params.push(hasta);
    }

    sql += ' ORDER BY entry_time DESC';
    return db.prepare(sql).all(...params);
};

// Obtener una sesión por ID
const getSessionById = (id) => {
    const sql = `SELECT * FROM sessions WHERE id = ?`;
    return db.prepare(sql).get(id);
};

// Registrar salida (exit_time y status = 'exited')
const exitSession = (id) => {
    const sql = `UPDATE sessions SET exit_time = CURRENT_TIMESTAMP, status = 'exited' WHERE id = ?`;
    const result = db.prepare(sql).run(id);
    return { id, changes: result.changes };
};

// Marcar como pagada
const paySession = (id) => {
    const sql = `UPDATE sessions SET status = 'paid' WHERE id = ?`;
    const result = db.prepare(sql).run(id);
    return { id, changes: result.changes };
};

// Exportar todas las funciones
module.exports = {
    createSession,
    getActiveSessions,
    getAllSessions,
    getSessionById,
    exitSession,
    paySession
};

































































































