const express = require('express');
const reporteController = require('../controllers/reporte.controller');

const router = express.Router();

// Generar reporte de personas en PDF
router.get(
    '/personas',
    reporteController.generarReportePersonas
);

module.exports = router;
