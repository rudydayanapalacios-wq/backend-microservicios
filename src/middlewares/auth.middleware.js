const jwt = require('jsonwebtoken');

const verificarToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({
            error: 'No se proporcionó un token de autenticación',
            detalles: []
        });
    }

    const partes = authHeader.split(' ');

    if (
        partes.length !== 2 ||
        partes[0] !== 'Bearer' ||
        !partes[1]
    ) {
        return res.status(401).json({
            error: 'Formato de token inválido',
            detalles: []
        });
    }

    const token = partes[1];

    try {
        const usuario = jwt.verify(token, process.env.JWT_SECRET);

        req.usuario = usuario;

        return next();

    } catch (error) {
        return res.status(401).json({
            error: 'Token inválido o expirado',
            detalles: []
        });
    }
};

module.exports = verificarToken;