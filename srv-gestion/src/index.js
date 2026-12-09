require('dotenv').config();

const express = require('express');
const cors = require('cors');

const sql = require('./config/database');
const verificarToken = require('./middlewares/auth.middleware');

const usuarioRoutes = require('./routes/usuario.routes');
const telefonoRoutes = require('./routes/telefono.routes');
const redSocialRoutes = require('./routes/redSocial.routes');
const perfilSocialRoutes = require('./routes/perfilSocial.routes');

const app = express();

// Orígenes permitidos para el frontend
const origenesPermitidos = (
    process.env.CORS_ORIGINS || 'http://localhost:8081'
)
    .split(',')
    .map(origen => origen.trim());

app.use(cors({
    origin: (origin, callback) => {
        // Permitir aplicaciones que no envían origen, como clientes móviles
        if (!origin || origenesPermitidos.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error('Origen no permitido por CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Ruta principal
app.get('/', (req, res) => {
    return res.status(200).json({
        mensaje: 'Microservicio de gestión funcionando'
    });
});

// Comprobar conexión con Supabase
app.get('/prueba-db', async (req, res) => {
    try {
        const resultado = await sql`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'personal_management'
        `;

        return res.status(200).json({
            mensaje: 'Conexión con PostgreSQL exitosa',
            tablas: resultado
        });
    } catch (error) {
        console.error('Error de conexión:', error);

        return res.status(500).json({
            error: 'No fue posible conectar con la base de datos',
            detalles: []
        });
    }
});

// Ruta protegida para comprobar JWT
app.get('/api/gestion/prueba', verificarToken, (req, res) => {
    return res.status(200).json({
        mensaje: 'Token válido. Acceso autorizado.',
        usuario: req.usuario
    });
});

// Rutas de gestión de personas
app.use('/api/gestion/usuarios', verificarToken, usuarioRoutes);
app.use('/api/gestion/telefonos', verificarToken, telefonoRoutes);
app.use('/api/gestion/redes-sociales', verificarToken, redSocialRoutes);
app.use('/api/gestion/perfiles-sociales', verificarToken, perfilSocialRoutes);

// Ruta no encontrada
app.use((req, res) => {
    return res.status(404).json({
        error: 'La ruta solicitada no existe',
        detalles: []
    });
});

// Manejo de errores
app.use((error, req, res, next) => {
    console.error('Error del servidor:', error);

    return res.status(500).json({
        error: 'Error interno del servidor',
        detalles: []
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Microservicio de gestión escuchando en el puerto ${PORT}`);
});