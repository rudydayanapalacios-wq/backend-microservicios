const { OAuth2Client } = require('google-auth-library');

// Crear el cliente de autenticación de Google
const clienteGoogle = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
);

// Exportar el cliente para utilizarlo en otros archivos
module.exports = clienteGoogle;