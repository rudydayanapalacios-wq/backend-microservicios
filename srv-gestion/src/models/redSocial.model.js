const sql = require('../config/database');

// Registrar una red social
const crearRedSocial = async (nombre) => {
    const resultado = await sql`
        INSERT INTO personal_management.redes_sociales
        (nombre)
        VALUES (${nombre})
        RETURNING id, nombre, estado
    `;

    return resultado[0];
};

// Consultar todas las redes sociales activas
const obtenerRedesSociales = async () => {
    return await sql`
        SELECT id, nombre, estado
        FROM personal_management.redes_sociales
        WHERE estado = 1
        ORDER BY id
    `;
};

// Consultar una red social por ID
const obtenerRedSocialPorId = async (id) => {
    const resultado = await sql`
        SELECT id, nombre, estado
        FROM personal_management.redes_sociales
        WHERE id = ${id}
        AND estado = 1
    `;

    return resultado[0] || null;
};

// Actualizar una red social
const actualizarRedSocial = async (id, nombre) => {
    const resultado = await sql`
        UPDATE personal_management.redes_sociales
        SET nombre = ${nombre}
        WHERE id = ${id}
        AND estado = 1
        RETURNING id, nombre, estado
    `;

    return resultado[0] || null;
};

// Eliminar una red social
const eliminarRedSocial = async (id) => {
    const resultado = await sql`
        UPDATE personal_management.redes_sociales
        SET estado = 0
        WHERE id = ${id}
        AND estado = 1
        AND NOT EXISTS (
            SELECT 1
            FROM personal_management.perfiles_sociales
            WHERE red_social_id = ${id}
            AND estado = 1
        )
        RETURNING id
    `;

    return resultado[0] || null;
};

// Comprobar si una red tiene perfiles asociados
const tienePerfiles = async (id) => {
    const resultado = await sql`
        SELECT id
        FROM personal_management.perfiles_sociales
        WHERE red_social_id = ${id}
        AND estado = 1
        LIMIT 1
    `;

    return resultado.length > 0;
};

module.exports = {
    crearRedSocial,
    obtenerRedesSociales,
    obtenerRedSocialPorId,
    actualizarRedSocial,
    eliminarRedSocial,
    tienePerfiles
};