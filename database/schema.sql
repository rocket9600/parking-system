CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_number TEXT NOT NULL,
    plate TEXT NOT NULL,
    entry_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    exit_time DATETIME,
    status TEXT DEFAULT 'active', -- 'active', 'paid', 'exited', 'cancelled'
    monto_cobrado REAL
);

CREATE TABLE IF NOT EXISTS tarifas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo_vehiculo TEXT NOT NULL UNIQUE,
    monto REAL NOT NULL,
    minutos_por_unidad INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
    clave TEXT PRIMARY KEY,
    valor TEXT NOT NULL
);

-- Valores iniciales: solo se insertan si esa fila específica todavía no existe
INSERT OR IGNORE INTO tarifas (tipo_vehiculo, monto, minutos_por_unidad) VALUES ('auto', 5.00, 30);
INSERT OR IGNORE INTO tarifas (tipo_vehiculo, monto, minutos_por_unidad) VALUES ('moto', 5.00, 60);
INSERT OR IGNORE INTO settings (clave, valor) VALUES ('capacidad_total', '50');
INSERT OR IGNORE INTO settings (clave, valor) VALUES ('minutos_limite_cancelacion', '10');
INSERT OR IGNORE INTO settings (clave, valor) VALUES ('ticket_siguiente', '1');
INSERT OR IGNORE INTO settings (clave, valor) VALUES ('ticket_maximo', '10000');




















































































