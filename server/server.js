require('dotenv').config();
    const express = require('express');
        const cors = require('cors');
            const path = require('path');
            const sessionRoutes = require('./routes/session');
        const tarifasRoutes = require('./routes/tarifas');
    const settingsRoutes = require('./routes/settings');

const app = express();
const PORT = process.env.PORT || 3000;

// Motor de plantillas (EJS)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/api/sessions', sessionRoutes);
app.use('/api/tarifas', tarifasRoutes);
app.use('/api/settings', settingsRoutes);

app.get('/', (req, res) => {
    res.render('dashboard');
});

app.get('/historial', (req, res) => {
    res.render('historial');
});

app.get('/tarifas', (req, res) => {
    res.render('tarifas');
});

app.get('/configuracion', (req, res) => {
    res.render('configuracion');
});

app.get('/api/test', (req, res) => {
    res.json({ mensaje: 'Backend funcionando' });
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});



















































































