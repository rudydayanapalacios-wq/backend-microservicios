const jwt = require('jsonwebtoken');

// Verificar el token de autenticación
const verificarToken = (req, res, next) => {
    try {
        const autorizacion = req.headers.authorization;

        if (!autorizacion || !autorizacion.startsWith('Bearer ')) {
            return res.status(401).json({
                error: 'Token de autenticación requerido',
                detalles: []
            });
        }

        const token = autorizacion.split(' ')[1];

        const datosUsuario = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.usuario = datosUsuario;

        next();

    } catch (error) {
        return res.status(401).json({
            error: 'Token inválido o expirado',
            detalles: []
        });
    }
};

module.exports = verificarToken;