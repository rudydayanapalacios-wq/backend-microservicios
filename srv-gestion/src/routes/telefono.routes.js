const express = require('express');
const router = express.Router();

const telefonoController = require('../controllers/telefono.controller');

router.get('/', telefonoController.obtenerTelefonos);

router.get('/usuario/:usuarioId', telefonoController.obtenerTelefonosPorUsuario);

router.post('/', telefonoController.crearTelefono);

router.put('/:id', telefonoController.actualizarTelefono);

router.delete('/:id', telefonoController.eliminarTelefono);

module.exports = router;