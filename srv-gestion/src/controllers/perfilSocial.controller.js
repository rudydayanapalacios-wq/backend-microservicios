const perfilSocialModel = require('../models/perfilSocial.model');
const PerfilSocial = require('../models/entities/PerfilSocial');

// Registrar un perfil social
const crearPerfilSocial = async (req, res, next) => {
    try {
        const { usuario_id, red_social_id, url } = req.body;

        const perfilValidado = new PerfilSocial(
            usuario_id,
            red_social_id,
            url
        );

        const perfil = await perfilSocialModel.crearPerfilSocial(
            perfilValidado.usuarioId,
            perfilValidado.redSocialId,
            perfilValidado.url
        );

        return res.status(201).json({
            mensaje: 'Perfil social registrado correctamente',
            perfil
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
                error: 'La persona ya tiene un perfil en esa red social',
                detalles: []
            });
        }

        if (error.code === '23503') {
            return res.status(404).json({
                error: 'La persona o la red social no existe',
                detalles: []
            });
        }

        next(error);
    }
};

// Consultar todos los perfiles sociales
const obtenerPerfilesSociales = async (req, res, next) => {
    try {
        const perfiles = await perfilSocialModel.obtenerPerfilesSociales();

        return res.status(200).json({
            mensaje: 'Perfiles sociales obtenidos correctamente',
            perfiles
        });
    } catch (error) {
        next(error);
    }
};

// Consultar perfiles por persona
const obtenerPerfilesPorUsuario = async (req, res, next) => {
    try {
        const { usuarioId } = req.params;

        if (!/^\d+$/.test(usuarioId)) {
            return res.status(400).json({
                error: 'El ID del usuario debe ser numérico',
                detalles: []
            });
        }

        const perfiles = await perfilSocialModel.obtenerPerfilesPorUsuario(usuarioId);

        return res.status(200).json({
            mensaje: 'Perfiles sociales de la persona obtenidos correctamente',
            perfiles
        });
    } catch (error) {
        next(error);
    }
};

// Actualizar un perfil social
const actualizarPerfilSocial = async (req, res, next) => {
    try {
        const { usuarioId, redSocialId } = req.params;
        const { url } = req.body;

        if (
            !/^\d+$/.test(usuarioId) ||
            !/^\d+$/.test(redSocialId)
        ) {
            return res.status(400).json({
                error: 'Los IDs deben ser numéricos',
                detalles: []
            });
        }

        const perfilValidado = new PerfilSocial(
            usuarioId,
            redSocialId,
            url
        );

        const perfil = await perfilSocialModel.actualizarPerfilSocial(
            perfilValidado.usuarioId,
            perfilValidado.redSocialId,
            perfilValidado.url
        );

        if (!perfil) {
            return res.status(404).json({
                error: 'Perfil social no encontrado',
                detalles: []
            });
        }

        return res.status(200).json({
            mensaje: 'Perfil social actualizado correctamente',
            perfil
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

// Eliminar un perfil social
const eliminarPerfilSocial = async (req, res, next) => {
    try {
        const { usuarioId, redSocialId } = req.params;

        if (
            !/^\d+$/.test(usuarioId) ||
            !/^\d+$/.test(redSocialId)
        ) {
            return res.status(400).json({
                error: 'Los IDs deben ser numéricos',
                detalles: []
            });
        }

        const perfil = await perfilSocialModel.eliminarPerfilSocial(
            usuarioId,
            redSocialId
        );

        if (!perfil) {
            return res.status(404).json({
                error: 'Perfil social no encontrado',
                detalles: []
            });
        }

        return res.status(200).json({
            mensaje: 'Perfil social eliminado correctamente'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    crearPerfilSocial,
    obtenerPerfilesSociales,
    obtenerPerfilesPorUsuario,
    actualizarPerfilSocial,
    eliminarPerfilSocial
};