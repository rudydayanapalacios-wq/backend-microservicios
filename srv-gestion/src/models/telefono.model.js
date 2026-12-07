const sql = require('../config/database');

// Registrar un teléfono
const crearTelefono = async (usuarioId, numero, tipo) => {
    const resultado = await sql`
        INSERT INTO personal_management.telefonos
        (usuario_id, numero, tipo)
        VALUES (${usuarioId}, ${numero}, ${tipo})
        RETURNING id, usuario_id, numero, tipo, estado
    `;

    return resultado[0];
};

// Consultar todos los teléfonos activos
const obtenerTelefonos = async () => {
    return await sql`
        SELECT
            t.id,
            t.usuario_id,
            u.nombre AS usuario,
            t.numero,
            t.tipo,
            t.estado
        FROM personal_management.telefonos t
        INNER JOIN personal_management.usuarios u
            ON t.usuario_id = u.id
        WHERE t.estado = 1
        AND u.estado = 1
        ORDER BY t.id
    `;
};

// Consultar teléfonos de una persona
const obtenerTelefonosPorUsuario = async (usuarioId) => {
    return await sql`
        SELECT
            id,
            usuario_id,
            numero,
            tipo,
            estado
        FROM personal_management.telefonos
        WHERE usuario_id = ${usuarioId}
        AND estado = 1
        ORDER BY id
    `;
};

// Actualizar un teléfono
const actualizarTelefono = async (id, numero, tipo) => {
    const resultado = await sql`
        UPDATE personal_management.telefonos
        SET
            numero = ${numero},
            tipo = ${tipo}
        WHERE id = ${id}
        AND estado = 1
        RETURNING id, usuario_id, numero, tipo, estado
    `;

    return resultado[0] || null;
};

// Eliminar un teléfono lógicamente
const eliminarTelefono = async (id) => {
    const resultado = await sql`
        UPDATE personal_management.telefonos
        SET estado = 0
        WHERE id = ${id}
        AND estado = 1
        RETURNING id
    `;

    return resultado[0] || null;
};

module.exports = {
    crearTelefono,
    obtenerTelefonos,
    obtenerTelefonosPorUsuario,
    actualizarTelefono,
    eliminarTelefono
};