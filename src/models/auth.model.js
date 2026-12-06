const sql = require('../config/database');

// Buscar un usuario por su correo electrónico
const buscarUsuarioPorCorreo = async (correo) => {
    const usuario = await sql`
        SELECT id, nombre, correo, correo_verificado, estado
        FROM authentication.usuarios
        WHERE LOWER(correo) = ${correo.toLowerCase()}
    `;

    return usuario[0] || null;
};


// Registrar un usuario con autenticación por correo
const crearUsuario = async (
    nombre,
    correo,
    passwordHash,
    codigoHash,
    expiraEn
) => {

    return await sql.begin(async (tx) => {

        // Crear el usuario
        const usuarioNuevo = await tx`
            INSERT INTO authentication.usuarios
            (nombre, correo)
            VALUES (${nombre}, ${correo})
            RETURNING id, nombre, correo
        `;

        const usuarioId = usuarioNuevo[0].id;

        // Registrar sus datos de autenticación
        await tx`
            INSERT INTO authentication.proveedores_autenticacion
            (usuario_id, proveedor, password_hash)
            VALUES (${usuarioId}, 'email', ${passwordHash})
        `;

        // Guardar el código de verificación
        await tx`
            INSERT INTO authentication.verificaciones_correo
            (usuario_id, token_hash, expira_en, ultimo_reenvio)
            VALUES (
                ${usuarioId},
                ${codigoHash},
                ${expiraEn},
                NOW()
            )
        `;

        return usuarioNuevo[0];
    });
};


// Buscar los datos de un usuario para iniciar sesión
const obtenerUsuarioLogin = async (correo) => {

    const usuario = await sql`
        SELECT id, correo, correo_verificado, estado
        FROM authentication.usuarios
        WHERE correo = ${correo}
    `;

    return usuario[0] || null;
};


// Buscar la contraseña registrada para un usuario
const obtenerProveedorEmail = async (usuarioId) => {

    const proveedor = await sql`
        SELECT password_hash
        FROM authentication.proveedores_autenticacion
        WHERE usuario_id = ${usuarioId}
        AND proveedor = 'email'
    `;

    return proveedor[0] || null;
};


// Buscar el perfil de un usuario
const obtenerPerfil = async (usuarioId) => {

    const usuario = await sql`
        SELECT id, correo, correo_verificado, estado
        FROM authentication.usuarios
        WHERE id = ${usuarioId}
    `;

    return usuario[0] || null;
};




module.exports = {
    buscarUsuarioPorCorreo,
    crearUsuario,
    obtenerUsuarioLogin,
    obtenerProveedorEmail,
    obtenerPerfil
};