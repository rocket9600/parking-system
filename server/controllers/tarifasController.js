const { getTarifas, actualizarTarifa } = require('../models/tarifas.js');

const listarTarifas = (req, res) => {
    try {
        const tarifas = getTarifas();
        res.json(tarifas);
    } catch (err) {
        console.error('Error al obtener tarifas:', err.message);
        res.status(500).json({ error: 'Error interno al obtener tarifas' });
    }
};

const actualizar = (req, res) => {
    try {
        const { tipo_vehiculo } = req.params;
        const { monto, minutos_por_unidad } = req.body;
        if (typeof monto !== 'number' || monto <= 0) {
            return res.status(400).json({ error: 'monto debe ser un número mayor a 0' });
        }
        if (!Number.isInteger(minutos_por_unidad) || minutos_por_unidad <= 0) {
            return res.status(400).json({ error: 'minutos_por_unidad debe ser un número entero mayor a 0' });
        }
        const result = actualizarTarifa(tipo_vehiculo, monto, minutos_por_unidad);
        if (result.changes === 0) {
            return res.status(404).json({ error: `No existe una tarifa para "${tipo_vehiculo}"` });
        }
        res.json({ message: 'Tarifa actualizada correctamente', tipo_vehiculo, monto, minutos_por_unidad });
    } catch (err) {
        console.error('Error al actualizar tarifa:', err.message);
        res.status(500).json({ error: 'Error interno al actualizar tarifa' });
    }
};

module.exports = { listarTarifas, actualizar };






































































































































































































