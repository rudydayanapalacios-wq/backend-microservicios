require('dotenv').config();

const express = require('express');
const reporteRoutes = require('./routes/reporte.routes');

const app = express();
const PUERTO = process.env.PORT || 3002;

// Permitir recibir datos JSON
app.use(express.json());

// Ruta principal
app.get('/', (req, res) => {
    res.json({
        mensaje: 'Microservicio de reportes funcionando'
    });
});

// Rutas de reportes
app.use('/api/reportes', reporteRoutes);

// Iniciar servidor
app.listen(PUERTO, () => {
    console.log(`Microservicio de reportes escuchando en el puerto ${PUERTO}`);
});