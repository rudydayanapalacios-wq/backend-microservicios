const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const verificarToken = require('../middlewares/auth.middleware');

// Rutas protegidas
router.get('/prueba', verificarToken, authController.prueba);
router.get('/perfil', verificarToken, authController.perfil);

// Registro e inicio de sesión
router.post('/registro', authController.registrar);
router.post('/login', authController.login);

// Verificación del correo
router.post('/verificar', authController.verificarCorreo);
router.post('/verificar-correo', authController.verificarCorreo);

// Reenvío de verificación
router.post('/reenviar-verificacion', authController.reenviarCodigo);
router.post('/reenviar-codigo', authController.reenviarCodigo);

// Autenticación con Google
router.get('/google', authController.iniciarSesionGoogle);
router.get('/google/callback', authController.callbackGoogle);

// Autenticación con Facebook
router.get('/facebook', authController.iniciarSesionFacebook);
router.get('/facebook/callback', authController.callbackFacebook);

// Intercambio del código OAuth por JWT
router.get('/oauth/resultado', authController.resultadoOAuth);
router.post('/oauth/token', authController.intercambiarCodigoOAuth);
router.post('/oauth/intercambiar', authController.intercambiarCodigoOAuth);

module.exports = router;