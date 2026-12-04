const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const verificarToken = require('../middlewares/auth.middleware');

router.get('/prueba', verificarToken, authController.prueba);

router.get('/perfil', verificarToken, authController.perfil);

router.post('/registro', authController.registrar);

router.post('/verificar-correo', authController.verificarCorreo);

router.post('/reenviar-codigo', authController.reenviarCodigo);

router.post('/login', authController.login);

// Autenticación con Google
router.get('/google', authController.iniciarSesionGoogle);

router.get('/google/callback', authController.callbackGoogle);


module.exports=router;