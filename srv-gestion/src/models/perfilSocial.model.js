const sql = require('../config/database');

// Registrar un perfil social
const crearPerfilSocial = async (usuarioId, redSocialId, url) => {
    const resultado = await sql`
        INSERT INTO personal_management.perfiles_sociales
        (usuario_id, red_social_id, url)
        VALUES (${usuarioId}, ${redSocialId}, ${url})
        RETURNING id, usuario_id, red_social_id, url, estado
    `;

    return resultado[0];
};

// Consultar todos los perfiles sociales activos
const obtenerPerfilesSociales = async () => {
    return await sql`
        SELECT
            p.id,
            p.usuario_id,
            u.nombre AS usuario,
            p.red_social_id,
            r.nombre AS red_social,
            p.url,
            p.estado
        FROM personal_management.perfiles_sociales p
        INNER JOIN personal_management.usuarios u
            ON p.usuario_id = u.id
        INNER JOIN personal_management.redes_sociales r
            ON p.red_social_id = r.id
        WHERE p.estado = 1
        AND u.estado = 1
        AND r.estado = 1
        ORDER BY p.id
    `;
};

// Consultar perfiles sociales de una persona
const obtenerPerfilesPorUsuario = async (usuarioId) => {
    return await sql`
        SELECT
            p.id,
            p.usuario_id,
            p.red_social_id,
            r.nombre AS red_social,
            p.url,
            p.estado
        FROM personal_management.perfiles_sociales p
        INNER JOIN personal_management.redes_sociales r
            ON p.red_social_id = r.id
        WHERE p.usuario_id = ${usuarioId}
        AND p.estado = 1
        AND r.estado = 1
        ORDER BY p.id
    `;
};

// Actualizar un perfil social
const actualizarPerfilSocial = async (usuarioId, redSocialId, url) => {
    const resultado = await sql`
        UPDATE personal_management.perfiles_sociales
        SET url = ${url}
        WHERE usuario_id = ${usuarioId}
        AND red_social_id = ${redSocialId}
        AND estado = 1
        RETURNING id, usuario_id, red_social_id, url, estado
    `;

    return resultado[0] || null;
};

// Eliminar un perfil social
const eliminarPerfilSocial = async (usuarioId, redSocialId) => {
    const resultado = await sql`
        UPDATE personal_management.perfiles_sociales
        SET estado = 0
        WHERE usuario_id = ${usuarioId}
        AND red_social_id = ${redSocialId}
        AND estado = 1
        RETURNING id
    `;

    return resultado[0] || null;
};

module.exports = {
    crearPerfilSocial,
    obtenerPerfilesSociales,
    obtenerPerfilesPorUsuario,
    actualizarPerfilSocial,
    eliminarPerfilSocial
};