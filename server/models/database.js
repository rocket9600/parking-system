const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, '../../database/sessions.db');

let db;
try {
    db = new Database(dbPath);
    console.log('✅ Conectado a SQLite en:', dbPath);
} catch (err) {
    console.error('❌ Error conectando a SQLite:', err.message);
}

// Crear tablas si no existen
try {
    const schemaPath = path.join(__dirname, '../../database/schema.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schemaSQL);
    console.log('✅ Tablas creadas/verificadas (sessions, tarifas, settings)');
} catch (err) {
    const rutaConTypoComun = path.join(__dirname, '../../database/scheme.sql');
    if (err.code === 'ENOENT' && fs.existsSync(rutaConTypoComun)) {
        console.error('❌ No se encontró schema.sql, pero SÍ existe scheme.sql (sin la "h") en esa misma carpeta. Renómbralo a schema.sql.');
    } else {
        console.error('❌ Error creando tablas:', err.message);
    }
}

// Migración: agregar la columna monto_cobrado si la base de datos es de antes de que existiera
try {
    const columnas = db.prepare("PRAGMA table_info(sessions)").all();
    const tieneMontoCobrado = columnas.some(col => col.name === 'monto_cobrado');
    if (!tieneMontoCobrado) {
        db.exec("ALTER TABLE sessions ADD COLUMN monto_cobrado REAL");
        console.log('✅ Columna monto_cobrado agregada a sessions');
    }
} catch (err) {
    console.error('❌ Error migrando la tabla sessions:', err.message);
}

module.exports = db;































































































