const express = require('express');
const router = express.Router();

const redSocialController = require('../controllers/redSocial.controller');

router.get('/', redSocialController.obtenerRedesSociales);

router.get('/:id', redSocialController.obtenerRedSocialPorId);

router.post('/', redSocialController.crearRedSocial);

router.put('/:id', redSocialController.actualizarRedSocial);

router.delete('/:id', redSocialController.eliminarRedSocial);

module.exports = router;