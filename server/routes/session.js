// server/routes/session.js

const express = require('express');
const router = express.Router();

// Importar todas las funciones del modelo
const {
    createSession,
    getActiveSessions,
    getAllSessions,
    getSessionById,
    exitSession,
    paySession
} = require('../models/session.js');

// --- RUTAS ---

// POST /api/sessions - Crear nueva sesión (entrada)
router.post('/', async (req, res) => {
    try {
        const { ticket_number, plate } = req.body;
        if (!ticket_number || !plate) {
            return res.status(400).json({ error: 'Faltan datos: ticket_number y plate son obligatorios' });
        }
        const newSession = await createSession(ticket_number, plate);
        res.status(201).json(newSession);
    } catch (err) {
        console.error('Error al crear sesión:', err.message);
        res.status(500).json({ error: 'Error interno al crear sesión' });
    }
});

// GET /api/sessions - Historial completo (opcional: ?desde=YYYY-MM-DD&hasta=YYYY-MM-DD)
router.get('/', async (req, res) => {
    try {
        const { desde, hasta } = req.query;
        const sessions = await getAllSessions(desde, hasta);
        res.json(sessions);
    } catch (err) {
        console.error('Error al obtener historial:', err.message);
        res.status(500).json({ error: 'Error interno al obtener historial' });
    }
});

// GET /api/sessions/active - Obtener todas las sesiones activas
router.get('/active', async (req, res) => {
    try {
        const sessions = await getActiveSessions();
        res.json(sessions);
    } catch (err) {
        console.error('Error al obtener sesiones activas:', err.message);
        res.status(500).json({ error: 'Error interno al obtener sesiones' });
    }
});

// GET /api/sessions/:id - Obtener una sesión por ID
router.get('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const session = await getSessionById(id);
        if (!session) {
            return res.status(404).json({ error: 'Sesión no encontrada' });
        }
        res.json(session);
    } catch (err) {
        console.error('Error al obtener sesión por ID:', err.message);
        res.status(500).json({ error: 'Error interno al obtener sesión' });
    }
});

// PUT /api/sessions/:id/exit - Registrar salida
router.put('/:id/exit', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const result = await exitSession(id);
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Sesión no encontrada o ya salió' });
        }
        res.json({ message: 'Salida registrada correctamente', id });
    } catch (err) {
        console.error('Error al registrar salida:', err.message);
        res.status(500).json({ error: 'Error interno al registrar salida' });
    }
});

// PUT /api/sessions/:id/pay - Marcar como pagada
router.put('/:id/pay', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const result = await paySession(id);
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Sesión no encontrada o ya pagada' });
        }
        res.json({ message: 'Sesión marcada como pagada', id });
    } catch (err) {
        console.error('Error al marcar como pagada:', err.message);
        res.status(500).json({ error: 'Error interno al marcar como pagada' });
    }
});

module.exports = router;








































































































































