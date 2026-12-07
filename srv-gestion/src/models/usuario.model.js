const sql = require('../config/database');

// Registrar una persona
const crearUsuario = async (nombre, fechaNacimiento, ciudad) => {
    const resultado = await sql`
        INSERT INTO personal_management.usuarios
        (nombre, fecha_nacimiento, ciudad)
        VALUES (${nombre}, ${fechaNacimiento}, ${ciudad})
        RETURNING id, nombre, fecha_nacimiento, ciudad, estado
    `;

    return resultado[0];
};

// Consultar todas las personas activas
const obtenerUsuarios = async () => {
    return await sql`
        SELECT
            id,
            nombre,
            fecha_nacimiento,
            EXTRACT(YEAR FROM AGE(fecha_nacimiento)) AS edad,
            ciudad,
            estado
        FROM personal_management.usuarios
        WHERE estado = 1
        ORDER BY id
    `;
};

// Consultar una persona por su ID
const obtenerUsuarioPorId = async (id) => {
    const resultado = await sql`
        SELECT
            id,
            nombre,
            fecha_nacimiento,
            EXTRACT(YEAR FROM AGE(fecha_nacimiento)) AS edad,
            ciudad,
            estado
        FROM personal_management.usuarios
        WHERE id = ${id}
        AND estado = 1
    `;

    const usuario = resultado[0];

    if (!usuario) {
        return null;
    }

    // Consultar los teléfonos activos de la persona
    const telefonos = await sql`
        SELECT
            id,
            numero,
            tipo,
            estado
        FROM personal_management.telefonos
        WHERE usuario_id = ${id}
        AND estado = 1
        ORDER BY id
    `;

    // Consultar los perfiles sociales activos de la persona
    const perfilesSociales = await sql`
        SELECT
            p.id,
            p.red_social_id,
            r.nombre AS red_social,
            p.url,
            p.estado
        FROM personal_management.perfiles_sociales p
        INNER JOIN personal_management.redes_sociales r
            ON p.red_social_id = r.id
        WHERE p.usuario_id = ${id}
        AND p.estado = 1
        AND r.estado = 1
        ORDER BY p.id
    `;

    return {
        ...usuario,
        telefonos,
        perfiles_sociales: perfilesSociales
    };
};

// Actualizar una persona
const actualizarUsuario = async (id, nombre, fechaNacimiento, ciudad) => {
    const resultado = await sql`
        UPDATE personal_management.usuarios
        SET
            nombre = ${nombre},
            fecha_nacimiento = ${fechaNacimiento},
            ciudad = ${ciudad}
        WHERE id = ${id}
        AND estado = 1
        RETURNING id, nombre, fecha_nacimiento, ciudad, estado
    `;

    return resultado[0] || null;
};

// Eliminar una persona lógicamente
const eliminarUsuario = async (id) => {
    const resultado = await sql`
        UPDATE personal_management.usuarios
        SET estado = 0
        WHERE id = ${id}
        AND estado = 1
        RETURNING id
    `;

    return resultado[0] || null;
};

module.exports = {
    crearUsuario,
    obtenerUsuarios,
    obtenerUsuarioPorId,
    actualizarUsuario,
    eliminarUsuario
};