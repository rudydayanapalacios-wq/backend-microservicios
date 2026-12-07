const express = require('express');
const router = express.Router();

const perfilSocialController = require('../controllers/perfilSocial.controller');

router.get('/', perfilSocialController.obtenerPerfilesSociales);

router.get('/usuario/:usuarioId', perfilSocialController.obtenerPerfilesPorUsuario);

router.post('/', perfilSocialController.crearPerfilSocial);

router.put('/:usuarioId/:redSocialId', perfilSocialController.actualizarPerfilSocial);

router.delete('/:usuarioId/:redSocialId', perfilSocialController.eliminarPerfilSocial);

module.exports = router;