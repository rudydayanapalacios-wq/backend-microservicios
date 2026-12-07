const telefonoModel = require('../models/telefono.model');
const Telefono = require('../models/entities/Telefono');

// Registrar un teléfono
const crearTelefono = async (req, res, next) => {
    try {
        const { usuario_id, numero, tipo } = req.body;

        const telefonoValidado = new Telefono(
            usuario_id,
            numero,
            tipo
        );

        const telefono = await telefonoModel.crearTelefono(
            telefonoValidado.usuarioId,
            telefonoValidado.numero,
            telefonoValidado.tipo
        );

        return res.status(201).json({
            mensaje: 'Teléfono registrado correctamente',
            telefono
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                error: error.message,
                detalles: []
            });
        }

        next(error);
    }
};

// Consultar todos los teléfonos
const obtenerTelefonos = async (req, res, next) => {
    try {
        const telefonos = await telefonoModel.obtenerTelefonos();

        return res.status(200).json({
            mensaje: 'Teléfonos obtenidos correctamente',
            telefonos
        });
    } catch (error) {
        next(error);
    }
};

// Consultar teléfonos por persona
const obtenerTelefonosPorUsuario = async (req, res, next) => {
    try {
        const { usuarioId } = req.params;

        if (!/^\d+$/.test(usuarioId)) {
            return res.status(400).json({
                error: 'El ID del usuario debe ser numérico',
                detalles: []
            });
        }

        const telefonos = await telefonoModel.obtenerTelefonosPorUsuario(usuarioId);

        return res.status(200).json({
            mensaje: 'Teléfonos de la persona obtenidos correctamente',
            telefonos
        });
    } catch (error) {
        next(error);
    }
};

// Actualizar un teléfono
const actualizarTelefono = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { numero, tipo } = req.body;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                error: 'El ID del teléfono debe ser numérico',
                detalles: []
            });
        }

        const telefonoValidado = new Telefono(
            null,
            numero,
            tipo
        );

        const telefono = await telefonoModel.actualizarTelefono(
            id,
            telefonoValidado.numero,
            telefonoValidado.tipo
        );

        if (!telefono) {
            return res.status(404).json({
                error: 'Teléfono no encontrado',
                detalles: []
            });
        }

        return res.status(200).json({
            mensaje: 'Teléfono actualizado correctamente',
            telefono
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                error: error.message,
                detalles: []
            });
        }

        next(error);
    }
};

// Eliminar un teléfono
const eliminarTelefono = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                error: 'El ID del teléfono debe ser numérico',
                detalles: []
            });
        }

        const telefono = await telefonoModel.eliminarTelefono(id);

        if (!telefono) {
            return res.status(404).json({
                error: 'Teléfono no encontrado',
                detalles: []
            });
        }

        return res.status(200).json({
            mensaje: 'Teléfono eliminado correctamente'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    crearTelefono,
    obtenerTelefonos,
    obtenerTelefonosPorUsuario,
    actualizarTelefono,
    eliminarTelefono
};