const obtenerUsuarios = async (token) => {
    try {
        const respuesta = await fetch(
            `${process.env.GESTION_URL}/api/gestion/usuarios`,
            {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            const error = new Error('Error al consultar las personas');
            error.status = respuesta.status;
            throw error;
        }

        return datos.usuarios;

    } catch (error) {
        if (error.status) {
            throw error;
        }

        const nuevoError = new Error('No fue posible conectar con Gestión');
        nuevoError.status = 503;
        throw nuevoError;
    }
};

const obtenerUsuarioPorId = async (id, token) => {
    try {
        const respuesta = await fetch(
            `${process.env.GESTION_URL}/api/gestion/usuarios/${id}`,
            {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            const error = new Error('Error al consultar los datos de la persona');
            error.status = respuesta.status;
            throw error;
        }

        return datos.usuario;

    } catch (error) {
        if (error.status) {
            throw error;
        }

        const nuevoError = new Error('No fue posible conectar con Gestión');
        nuevoError.status = 503;
        throw nuevoError;
    }
};

module.exports = {
    obtenerUsuarios,
    obtenerUsuarioPorId
};