const redSocialModel = require('../models/redSocial.model');
const RedSocial = require('../models/entities/RedSocial');

// Registrar una red social
const crearRedSocial = async (req, res, next) => {
    try {
        const redSocial = new RedSocial(req.body.nombre);

        const resultado = await redSocialModel.crearRedSocial(
            redSocial.nombre
        );

        res.status(201).json({
            mensaje: 'Red social registrada correctamente',
            redSocial: resultado
        });

    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                error: error.message,
                detalles: []
            });
        }

        if (error.code === '23505') {
            return res.status(409).json({
                error: 'La red social ya existe',
                detalles: []
            });
        }

        next(error);
    }
};

// Obtener todas las redes sociales
const obtenerRedesSociales = async (req, res, next) => {
    try {
        const redes = await redSocialModel.obtenerRedesSociales();

        res.json(redes);

    } catch (error) {
        next(error);
    }
};

// Obtener una red social por ID
const obtenerRedSocialPorId = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                error: 'El ID de la red social no es válido',
                detalles: []
            });
        }

        const redSocial = await redSocialModel.obtenerRedSocialPorId(id);

        if (!redSocial) {
            return res.status(404).json({
                error: 'Red social no encontrada',
                detalles: []
            });
        }

        res.json(redSocial);

    } catch (error) {
        next(error);
    }
};

// Actualizar una red social
const actualizarRedSocial = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                error: 'El ID de la red social no es válido',
                detalles: []
            });
        }

        const redSocial = new RedSocial(req.body.nombre);

        const resultado = await redSocialModel.actualizarRedSocial(
            id,
            redSocial.nombre
        );

        if (!resultado) {
            return res.status(404).json({
                error: 'Red social no encontrada',
                detalles: []
            });
        }

        res.json({
            mensaje: 'Red social actualizada correctamente',
            redSocial: resultado
        });

    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                error: error.message,
                detalles: []
            });
        }

        if (error.code === '23505') {
            return res.status(409).json({
                error: 'La red social ya existe',
                detalles: []
            });
        }

        next(error);
    }
};

// Eliminar una red social
const eliminarRedSocial = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                error: 'El ID de la red social no es válido',
                detalles: []
            });
        }

        const tienePerfiles = await redSocialModel.tienePerfiles(id);

        if (tienePerfiles) {
            return res.status(409).json({
                error: 'No se puede eliminar una red social que tiene perfiles asociados',
                detalles: []
            });
        }

        const resultado = await redSocialModel.eliminarRedSocial(id);

        if (!resultado) {
            return res.status(404).json({
                error: 'Red social no encontrada',
                detalles: []
            });
        }

        res.json({
            mensaje: 'Red social eliminada correctamente'
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    crearRedSocial,
    obtenerRedesSociales,
    obtenerRedSocialPorId,
    actualizarRedSocial,
    eliminarRedSocial
};