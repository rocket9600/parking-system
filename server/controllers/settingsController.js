const { getSettings, actualizarSetting } = require('../models/settings.js');

const AJUSTES_ENTEROS_POSITIVOS = ['capacidad_total', 'minutos_limite_cancelacion', 'ticket_maximo'];

const listarSettings = (req, res) => {
    try {
        const settings = getSettings();
        res.json(settings);
    } catch (err) {
        console.error('Error al obtener settings:', err.message);
        res.status(500).json({ error: 'Error interno al obtener la configuración' });
    }
};

const actualizar = (req, res) => {
    try {
        const { clave } = req.params;
        const { valor } = req.body;
        if (valor === undefined || valor === null || String(valor).trim() === '') {
            return res.status(400).json({ error: 'valor es obligatorio' });
        }
        if (AJUSTES_ENTEROS_POSITIVOS.includes(clave)) {
            const numero = Number(valor);
            if (!Number.isInteger(numero) || numero <= 0) {
                return res.status(400).json({ error: `${clave} debe ser un número entero mayor a 0` });
            }
        }
        const result = actualizarSetting(clave, valor);
        if (result.changes === 0) {
            return res.status(404).json({ error: `No existe un ajuste llamado "${clave}"` });
        }
        res.json({ message: 'Configuración actualizada correctamente', clave, valor });
    } catch (err) {
        console.error('Error al actualizar setting:', err.message);
        res.status(500).json({ error: 'Error interno al actualizar la configuración' });
    }
};

module.exports = { listarSettings, actualizar };

































































































































































































