const express = require('express');
const verificarToken = require('../middlewares/auth.middleware');
const reporteController = require('../controllers/reporte.controller');

const router = express.Router();

// Generar reporte de personas en PDF
router.get(
    '/personas',
    verificarToken,
    reporteController.generarReportePersonas
);

module.exports = router;