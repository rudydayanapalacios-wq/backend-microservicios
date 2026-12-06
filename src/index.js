require('dotenv').config();

const express = require('express');
const sql = require('./config/database');
const authRoutes = require('./routes/auth.routes');

const app = express();

// Configuración de Express
app.use(express.json());

// Rutas del microservicio
app.use('/api/auth', authRoutes);

// Ruta principal
app.get('/', (req, res) => {
    return res.status(200).send(
        'Microservicio de autenticación funcionando'
    );
});

// Comprobar conexión con la base de datos
app.get('/prueba-db', async (req, res) => {
    try {
        const resultado = await sql`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'authentication'
        `;

        return res.status(200).json({
            mensaje: 'Conexión con PostgreSQL exitosa',
            resultado: resultado
        });

    } catch (error) {
        console.error('Error de conexión:', error);

        return res.status(500).json({
            error: 'No fue posible conectar con la base de datos',
            detalles: []
        });
    }
});

// Ruta no encontrada
app.use((req, res) => {
    return res.status(404).json({
        error: 'La ruta solicitada no existe',
        detalles: []
    });
});

// Manejador centralizado de errores
app.use((error, req, res, next) => {
    console.error('Error del servidor:', error);

    return res.status(error.status || 500).json({
        error: error.status
            ? error.message
            : 'Error interno del servidor',
        detalles: []
    });
});

// Iniciar servidor
const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
    console.log(
        `Microservicio de autenticación escuchando en el puerto ${PORT}`
    );
});