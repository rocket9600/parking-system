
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

// Crear tabla si no existe
try {
    const schemaPath = path.join(__dirname, '../../database/scheme.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schemaSQL);
    console.log('✅ Tabla "sessions" creada/verificada');
} catch (err) {
    console.error('❌ Error creando tabla:', err.message);
}

module.exports = db;


































































































