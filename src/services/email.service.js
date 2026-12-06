const emailjs = require('@emailjs/nodejs');

// Enviar código de verificación por correo
const enviarCodigo = async (correo, codigo) => {

    const parametros = {
        to_email: correo,
        codigo: codigo
    };

    try {
        const respuesta = await emailjs.send(
            process.env.EMAILJS_SERVICE_ID,
            process.env.EMAILJS_TEMPLATE_ID,
            parametros,
            {
                publicKey: process.env.EMAILJS_PUBLIC_KEY,
                privateKey: process.env.EMAILJS_PRIVATE_KEY
            }
        );

        console.log('Respuesta de EmailJS:', respuesta);

        return respuesta;

    } catch (error) {
        console.error('Error al enviar el correo:', error);
        throw error;
    }
};

module.exports = {
    enviarCodigo
};