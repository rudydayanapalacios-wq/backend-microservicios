require('dotenv').config();

const express = require('express');
const cors = require('cors');

const reporteRoutes = require('./routes/reporte.routes');

const app = express();
const PUERTO = process.env.PORT || 3002;

// Orígenes permitidos para el frontend
const origenesPermitidos = (
    process.env.CORS_ORIGINS || 'http://localhost:8081'
)
    .split(',')
    .map(origen => origen.trim());

app.use(cors({
    origin: (origin, callback) => {
        // Permitir aplicaciones móviles y solicitudes sin origen
        if (!origin || origenesPermitidos.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error('Origen no permitido por CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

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