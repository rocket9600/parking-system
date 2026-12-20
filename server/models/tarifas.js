const db = require('./database.js');

const getTarifas = () => {
    const sql = `SELECT tipo_vehiculo, monto, minutos_por_unidad FROM tarifas`;
    return db.prepare(sql).all();
};

const actualizarTarifa = (tipo_vehiculo, monto, minutos_por_unidad) => {
    const sql = `UPDATE tarifas SET monto = ?, minutos_por_unidad = ? WHERE tipo_vehiculo = ?`;
    const result = db.prepare(sql).run(monto, minutos_por_unidad, tipo_vehiculo);
    return { changes: result.changes };
};

module.exports = { getTarifas, actualizarTarifa };