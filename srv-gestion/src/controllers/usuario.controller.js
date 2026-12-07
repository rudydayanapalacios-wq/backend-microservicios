const usuarioModel = require('../models/usuario.model');
const Usuario = require('../models/entities/Usuario');

// Registrar una persona
const crearUsuario = async (req, res, next) => {
    try {
        const { nombre, fecha_nacimiento, ciudad } = req.body;

        const usuarioValidado = new Usuario(
            nombre,
            fecha_nacimiento,
            ciudad
        );

        const usuario = await usuarioModel.crearUsuario(
            usuarioValidado.nombre,
            usuarioValidado.fechaNacimiento,
            usuarioValidado.ciudad
        );

        return res.status(201).json({
            mensaje: 'Persona registrada correctamente',
            usuario
        });
    } catch (error) {
        if (error instanceof Error && error.name === 'Error') {
            return res.status(400).json({
                error: error.message,
                detalles: []
            });
        }

        next(error);
    }
};

// Consultar todas las personas
const obtenerUsuarios = async (req, res, next) => {
    try {
        const usuarios = await usuarioModel.obtenerUsuarios();

        return res.status(200).json({
            mensaje: 'Personas obtenidas correctamente',
            usuarios
        });
    } catch (error) {
        next(error);
    }
};

// Consultar una persona por ID
const obtenerUsuarioPorId = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                error: 'El ID debe ser numérico',
                detalles: []
            });
        }

        const usuario = await usuarioModel.obtenerUsuarioPorId(id);

        if (!usuario) {
            return res.status(404).json({
                error: 'Persona no encontrada',
                detalles: []
            });
        }

        return res.status(200).json({
            mensaje: 'Persona obtenida correctamente',
            usuario
        });
    } catch (error) {
        next(error);
    }
};

// Actualizar una persona
const actualizarUsuario = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { nombre, fecha_nacimiento, ciudad } = req.body;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                error: 'El ID debe ser numérico',
                detalles: []
            });
        }

        const usuarioValidado = new Usuario(
            nombre,
            fecha_nacimiento,
            ciudad
        );

        const usuario = await usuarioModel.actualizarUsuario(
            id,
            usuarioValidado.nombre,
            usuarioValidado.fechaNacimiento,
            usuarioValidado.ciudad
        );

        if (!usuario) {
            return res.status(404).json({
                error: 'Persona no encontrada',
                detalles: []
            });
        }

        return res.status(200).json({
            mensaje: 'Persona actualizada correctamente',
            usuario
        });
    } catch (error) {
        if (error instanceof Error && error.name === 'Error') {
            return res.status(400).json({
                error: error.message,
                detalles: []
            });
        }

        next(error);
    }
};

// Eliminar una persona
const eliminarUsuario = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                error: 'El ID debe ser numérico',
                detalles: []
            });
        }

        const usuario = await usuarioModel.eliminarUsuario(id);

        if (!usuario) {
            return res.status(404).json({
                error: 'Persona no encontrada',
                detalles: []
            });
        }

        return res.status(200).json({
            mensaje: 'Persona eliminada correctamente'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    crearUsuario,
    obtenerUsuarios,
    obtenerUsuarioPorId,
    actualizarUsuario,
    eliminarUsuario
};