const express = require('express');
const router = express.Router();

const {
    createSession,
    getActiveSessions,
    getAllSessions,
    getResumenHoy,
    getSessionById,
    exitSession,
    cancelSession,
    paySession
} = require('../models/session.js');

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

router.get('/active', async (req, res) => {
    try {
        const sessions = await getActiveSessions();
        res.json(sessions);
    } catch (err) {
        console.error('Error al obtener sesiones activas:', err.message);
        res.status(500).json({ error: 'Error interno al obtener sesiones' });
    }
});

router.get('/resumen-hoy', async (req, res) => {
    try {
        const resumen = await getResumenHoy();
        res.json(resumen);
    } catch (err) {
        console.error('Error al obtener el resumen del día:', err.message);
        res.status(500).json({ error: 'Error interno al obtener el resumen del día' });
    }
});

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

router.put('/:id/exit', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const result = await exitSession(id);
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Sesión no encontrada o ya salió' });
        }
        res.json({ message: 'Salida registrada correctamente', id, monto_cobrado: result.monto_cobrado });
    } catch (err) {
        console.error('Error al registrar salida:', err.message);
        res.status(500).json({ error: 'Error interno al registrar salida' });
    }
});

router.put('/:id/cancel', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const result = await cancelSession(id);
        if (!result.ok) {
            if (result.motivo === 'no_encontrada') {
                return res.status(404).json({ error: 'Sesión no encontrada' });
            }
            if (result.motivo === 'no_activa') {
                return res.status(409).json({ error: 'Esta sesión ya no está activa, no se puede cancelar' });
            }
            if (result.motivo === 'fuera_de_limite') {
                return res.status(403).json({ error: `Ya pasaron más de ${result.limite} minutos desde la entrada, no se puede cancelar` });
            }
            return res.status(400).json({ error: 'No se pudo cancelar la entrada' });
        }
        res.json({ message: 'Entrada cancelada correctamente', id });
    } catch (err) {
        console.error('Error al cancelar entrada:', err.message);
        res.status(500).json({ error: 'Error interno al cancelar la entrada' });
    }
});

router.put('/:id/pay', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const result = await paySession(id);
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Sesión no encontrada, cancelada o ya pagada' });
        }
        res.json({ message: 'Sesión marcada como pagada', id });
    } catch (err) {
        console.error('Error al marcar como pagada:', err.message);
        res.status(500).json({ error: 'Error interno al marcar como pagada' });
    }
});

module.exports = router;




































































































































