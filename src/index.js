require('dotenv').config();
const sql = require('./config/database');
const express = require('express');
const app = express();
app.use(express.json());
const authRoutes = require('./routes/auth.routes');
app.use('/api/auth',authRoutes);
const PORT = process.env.PORT || 3001;

app.get('/', (req, res) => {
    res.send('Microservicio de autenticación funcionando');
});


app.get('/prueba-db', async (req, res) => {
    try {
        const resultado = await sql`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'authentication'
        `;

        res.json({
            mensaje: 'Conexión con PostgreSQL exitosa',
            resultado: resultado
        });

    } catch (error) {
        console.error('Error de conexión:', error.message);

        res.status(500).json({
            error: 'No fue posible conectar con la base de datos'
        });
    }
});




app.listen(PORT, () => {
    console.log(`Microservicio de autenticación escuchando en el puerto ${PORT}`);
});


