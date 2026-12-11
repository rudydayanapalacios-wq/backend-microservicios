    const sql = require('../config/database');
    const bcrypt = require('bcrypt');
    const crypto = require('crypto');
    const jwt = require('jsonwebtoken');
    const {enviarCodigo} = require('../services/email.service');
    const clienteGoogle = require('../config/google');
    const clienteFacebook = require('../config/facebook');
    const authModel = require('../models/auth.model');
    const OAuthStrategyFactory = require('../strategies/oauth/OAuthStrategyFactory');

    // Redirigir los errores de autenticación OAuth a la aplicación

    const obtenerRedirectsPermitidos = () => [
        ...(process.env.APP_REDIRECT_URL || '').split(','),
        ...(process.env.APP_REDIRECT_URLS || '').split(','),
        // Deep link fijo de la app Android/iOS (expo.scheme en app.json).
        'mirutica://oauth'
    ]
        .map((url) => url.trim())
        .filter(Boolean);

    const obtenerRedirectSolicitado = (req) => {
        const redirectUrl = req.query.redirect_uri;

        if (redirectUrl === undefined) return null;

        if (
            typeof redirectUrl !== 'string' ||
            !obtenerRedirectsPermitidos().includes(redirectUrl)
        ) {
            const error = new Error('App redirect URL is not allowed');
            error.status = 400;
            throw error;
        }

        return redirectUrl;
    };

    const crearEstadoOAuth = (redirectUrl) => {
        const nonce = crypto.randomBytes(32).toString('hex');

        if (!redirectUrl) return nonce;

        const destinoCodificado = Buffer
            .from(redirectUrl, 'utf8')
            .toString('base64url');

        return `${nonce}.${destinoCodificado}`;
    };

    const obtenerRedirectDesdeEstado = (state) => {
        const separador = state.indexOf('.');

        if (separador === -1) return process.env.APP_REDIRECT_URL;

        const destinoCodificado = state.slice(separador + 1);
        const redirectUrl = Buffer
            .from(destinoCodificado, 'base64url')
            .toString('utf8');

        if (!obtenerRedirectsPermitidos().includes(redirectUrl)) {
            throw new Error('OAuth redirect URL is no longer allowed');
        }

        return redirectUrl;
    };

    const crearUrlRetornoOAuth = (state, nombreParametro, valor) => {
        const url = new URL(obtenerRedirectDesdeEstado(state));
        url.searchParams.set(nombreParametro, valor);
        return url.toString();
    };

    const responderErrorGoogle = (res, redirectUrl, mensaje, status = 400) => {
        if (obtenerRedirectsPermitidos().includes(redirectUrl)) {
            const url = new URL(redirectUrl);
            url.searchParams.set('error', mensaje);
            return res.redirect(url.toString());
        }

        return res.status(status).json({ error: mensaje, detalles: [] });
    };



const iniciarSesionGoogle = async (req, res) => {
    let redirectSolicitado = null;

    try {
        redirectSolicitado = obtenerRedirectSolicitado(req);
        const estado = crearEstadoOAuth(redirectSolicitado);

        // Crear el hash del estado
        const estadoHash = crypto
            .createHash('sha256')
            .update(estado)
            .digest('hex');

        // Establecer una duración de 10 minutos
        const expiraEn = new Date(Date.now() + 10 * 60 * 1000);

        // Guardar el estado en la base de datos
        await sql`
            INSERT INTO authentication.estados_oauth
            (proveedor, estado_hash, expira_en)
            VALUES ('google', ${estadoHash}, ${expiraEn})
        `;

       // Crear la estrategia de Google
        const estrategiaGoogle = OAuthStrategyFactory.crearEstrategia(
            'google',
            clienteGoogle
        );

        // Generar la dirección de autenticación
        const urlGoogle = estrategiaGoogle.generarUrlAutorizacion(estado);

        // Redirigir al usuario a Google
        return res.redirect(urlGoogle);

    } catch (error) {
        console.error('Error al iniciar sesión con Google:', error);

        return responderErrorGoogle(
            res,
            redirectSolicitado,
            'No se pudo iniciar la autenticación con Google',
            error.status || 500
        );
    }
};








const callbackGoogle = async (req, res) => {
    const { state } = req.query;

    try {
        const { code } = req.query;

        if (
            typeof code !== 'string' ||
            typeof state !== 'string' ||
            !code ||
            !state
        ) {
            return responderErrorGoogle(
                res,
                typeof state === 'string' ? obtenerRedirectDesdeEstado(state) : null,
                'La autenticación con Google fue cancelada o no se recibió la información necesaria'
            );
        }

        // Generar el hash del estado recibido
        const estadoHash = crypto
            .createHash('sha256')
            .update(state)
            .digest('hex');

        // Validar el estado y marcarlo como usado
        const resultadoEstado = await sql`
            UPDATE authentication.estados_oauth
            SET usado = true
            WHERE proveedor = 'google'
            AND estado_hash = ${estadoHash}
            AND usado = false
            AND expira_en > NOW()
            RETURNING id
        `;

        if (resultadoEstado.length === 0) {
            return responderErrorGoogle(
                res,
                obtenerRedirectDesdeEstado(state),
                'El estado de autenticación no es válido o ha expirado'
            );
        }

        // Intercambiar el código por los tokens de Google
        const { tokens } = await clienteGoogle.getToken(code);

        if (!tokens.id_token) {
            return responderErrorGoogle(
                res,
                obtenerRedirectDesdeEstado(state),
                'Google no proporcionó un token de identificación'
            );
        }

        // Verificar el token de identificación
        const ticket = await clienteGoogle.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const datosGoogle = ticket.getPayload();

        if (!datosGoogle) {
            return responderErrorGoogle(
                res,
                obtenerRedirectDesdeEstado(state),
                'No se pudieron obtener los datos de Google'
            );
        }

        // Extraer los datos del usuario
        const { sub, email, name } = datosGoogle;

        if (!sub || !email || !name) {
            return responderErrorGoogle(
                res,
                obtenerRedirectDesdeEstado(state),
                'Google no proporcionó todos los datos necesarios'
            );
        }

        if (!datosGoogle.email_verified) {
            return responderErrorGoogle(
                res,
                obtenerRedirectDesdeEstado(state),
                'El correo electrónico de Google no está verificado'
            );
        }

        const correoGoogle = email.trim().toLowerCase();

        // Generar un código OAuth aleatorio
        const codigoOAuth = crypto.randomBytes(32).toString('hex');

        // Generar el hash del código
        const codigoHash = crypto
            .createHash('sha256')
            .update(codigoOAuth)
            .digest('hex');

        // Establecer una duración de 5 minutos
        const expiraEn = new Date(Date.now() + 5 * 60 * 1000);

        // Ejecutar las operaciones en una transacción
        await sql.begin(async (tx) => {

            let usuarioId;

            // Buscar si ya existe una cuenta vinculada con Google
            const proveedorGoogle = await tx`
                SELECT usuario_id
                FROM authentication.proveedores_autenticacion
                WHERE proveedor = 'google'
                AND identificador_proveedor = ${sub}
            `;

            if (proveedorGoogle.length > 0) {

                const usuarioGoogle = await tx`
                    SELECT id, correo, nombre, estado
                    FROM authentication.usuarios
                    WHERE id = ${proveedorGoogle[0].usuario_id}
                `;

                if (usuarioGoogle.length === 0) {
                    const error = new Error('La cuenta de usuario no existe');
                    error.status = 401;
                    throw error;
                }

                if (!usuarioGoogle[0].estado) {
                    const error = new Error('La cuenta de usuario está desactivada');
                    error.status = 403;
                    throw error;
                }

                usuarioId = usuarioGoogle[0].id;

            } else {

                // Buscar una cuenta existente por correo
                const usuarioExistente = await tx`
                    SELECT id, correo, nombre, correo_verificado, estado
                    FROM authentication.usuarios
                    WHERE LOWER(correo) = LOWER(${correoGoogle})
                `;

                if (usuarioExistente.length > 0) {

                    if (!usuarioExistente[0].estado) {
                        const error = new Error('La cuenta de usuario está desactivada');
                        error.status = 403;
                        throw error;
                    }

                    usuarioId = usuarioExistente[0].id;

                    // Anular la contraseña si la cuenta no estaba verificada
                    if (!usuarioExistente[0].correo_verificado) {
                        await tx`
                            UPDATE authentication.proveedores_autenticacion
                            SET password_hash = NULL
                            WHERE usuario_id = ${usuarioId}
                            AND proveedor = 'email'
                        `;
                    }

                    // Google confirmó que el correo está verificado
                    await tx`
                        UPDATE authentication.usuarios
                        SET correo_verificado = true
                        WHERE id = ${usuarioId}
                    `;

                } else {

                    // Crear un usuario nuevo
                    const nuevoUsuario = await tx`
                        INSERT INTO authentication.usuarios
                        (nombre, correo, correo_verificado)
                        VALUES (${name}, ${correoGoogle}, true)
                        RETURNING id
                    `;

                    usuarioId = nuevoUsuario[0].id;
                }

                // Registrar el proveedor de autenticación
                await tx`
                    INSERT INTO authentication.proveedores_autenticacion
                    (usuario_id, proveedor, identificador_proveedor, password_hash)
                    VALUES (
                        ${usuarioId},
                        'google',
                        ${sub},
                        NULL
                    )
                    ON CONFLICT DO NOTHING
                `;

                // Comprobar que Google quedó vinculado al usuario correcto
                const proveedorRegistrado = await tx`
                    SELECT usuario_id
                    FROM authentication.proveedores_autenticacion
                    WHERE proveedor = 'google'
                    AND identificador_proveedor = ${sub}
                `;

                if (
                    proveedorRegistrado.length === 0 ||
                    String(proveedorRegistrado[0].usuario_id) !== String(usuarioId)
                ) {
                    throw new Error('No fue posible vincular la cuenta de Google');
                }
            }

            // Guardar el código OAuth temporal
            await tx`
                INSERT INTO authentication.codigos_oauth
                (usuario_id, codigo_hash, expira_en)
                VALUES (${usuarioId}, ${codigoHash}, ${expiraEn})
            `;
        });

        // Redirigir a la aplicación con el código OAuth
        return res.redirect(
            crearUrlRetornoOAuth(state, 'codigo', codigoOAuth)
        );

    } catch (error) {
        console.error('Error en el callback de Google:', error);

        let redirectUrl = null;
        try {
            redirectUrl = typeof state === 'string'
                ? obtenerRedirectDesdeEstado(state)
                : null;
        } catch {
            // Si el estado ya no es seguro, mantener el error en el servidor.
        }

        return responderErrorGoogle(
            res,
            redirectUrl,
            error.status ? error.message : 'Error durante la autenticación con Google',
            error.status || 500
        );
    }
};









// Iniciar autenticación con Facebook
const iniciarSesionFacebook = async (req, res) => {
    try {
        const estado = crypto.randomBytes(32).toString('hex');

        const estadoHash = crypto
            .createHash('sha256')
            .update(estado)
            .digest('hex');

        const expiraEn = new Date(Date.now() + 10 * 60 * 1000);

        await sql`
            INSERT INTO authentication.estados_oauth
            (proveedor, estado_hash, expira_en)
            VALUES ('facebook', ${estadoHash}, ${expiraEn})
        `;

        // Crear la estrategia de Facebook
        const estrategiaFacebook = OAuthStrategyFactory.crearEstrategia(
            'facebook',
            clienteFacebook
        );

        // Generar la dirección de autenticación
        const urlFacebook = estrategiaFacebook.generarUrlAutorizacion(estado);

        return res.redirect(urlFacebook);

    } catch (error) {
        console.error('Error al iniciar sesión con Facebook:', error);

        return res.status(500).json({
            error: 'No se pudo iniciar la autenticación con Facebook',
            detalles: []
        });
    }
};






// Recibir respuesta de Facebook
const callbackFacebook = async (req, res) => {
    try {
        const { code, state } = req.query;

        if (
            typeof code !== 'string' ||
            typeof state !== 'string' ||
            !code ||
            !state
        ) {
            return res.status(400).json({
                error: 'No se recibió la información necesaria de Facebook',
                detalles: []
            });
        }

        // Generar hash del estado
        const estadoHash = crypto
            .createHash('sha256')
            .update(state)
            .digest('hex');

        // Validar y consumir el estado
        const resultadoEstado = await sql`
            UPDATE authentication.estados_oauth
            SET usado = true
            WHERE proveedor = 'facebook'
            AND estado_hash = ${estadoHash}
            AND usado = false
            AND expira_en > NOW()
            RETURNING id
        `;

        if (resultadoEstado.length === 0) {
            return res.status(400).json({
                error: 'El estado de Facebook no es válido o ha expirado',
                detalles: []
            });
        }

        // Intercambiar el código por el token de acceso
        const parametrosToken = new URLSearchParams({
            client_id: clienteFacebook.clientId,
            client_secret: clienteFacebook.clientSecret,
            redirect_uri: clienteFacebook.redirectUri,
            code: code
        });

        const respuestaToken = await fetch(
            `https://graph.facebook.com/v27.0/oauth/access_token?${parametrosToken}`
        );

        const datosToken = await respuestaToken.json();

        if (!respuestaToken.ok || !datosToken.access_token) {
            return res.status(400).json({
                error: 'No se pudo obtener el token de Facebook',
                detalles: []
            });
        }

        // Consultar los datos del usuario en Facebook
        const parametrosUsuario = new URLSearchParams({
            fields: 'id,name,email',
            access_token: datosToken.access_token
        });

        const respuestaUsuario = await fetch(
            `https://graph.facebook.com/v27.0/me?${parametrosUsuario}`
        );

        const datosFacebook = await respuestaUsuario.json();

        if (!respuestaUsuario.ok) {
            return res.status(400).json({
                error: 'No se pudieron obtener los datos de Facebook',
                detalles: []
            });
        }

        const { id, name, email } = datosFacebook;

        if (!id || !name || !email) {
            return res.status(400).json({
                error: 'Facebook no proporcionó un correo electrónico y los datos necesarios',
                detalles: []
            });
        }

        const correoFacebook = email.trim().toLowerCase();

        // Generar código OAuth temporal
        const codigoOAuth = crypto.randomBytes(32).toString('hex');

        const codigoHash = crypto
            .createHash('sha256')
            .update(codigoOAuth)
            .digest('hex');

        const expiraEn = new Date(Date.now() + 5 * 60 * 1000);

        // Registrar o vincular el usuario
        await sql.begin(async (tx) => {

            let usuarioId;

            // Buscar cuenta vinculada con Facebook
            const proveedorFacebook = await tx`
                SELECT usuario_id
                FROM authentication.proveedores_autenticacion
                WHERE proveedor = 'facebook'
                AND identificador_proveedor = ${id}
            `;

            if (proveedorFacebook.length > 0) {

                const usuarioFacebook = await tx`
                    SELECT id, estado
                    FROM authentication.usuarios
                    WHERE id = ${proveedorFacebook[0].usuario_id}
                `;

                if (usuarioFacebook.length === 0) {
                    const error = new Error('La cuenta de usuario no existe');
                    error.status = 401;
                    throw error;
                }

                if (!usuarioFacebook[0].estado) {
                    const error = new Error('La cuenta está desactivada');
                    error.status = 403;
                    throw error;
                }

                usuarioId = usuarioFacebook[0].id;

            } else {

                // Buscar una cuenta existente por correo
                const usuarioExistente = await tx`
                    SELECT id, correo_verificado, estado
                    FROM authentication.usuarios
                    WHERE LOWER(correo) = LOWER(${correoFacebook})
                `;

                if (usuarioExistente.length > 0) {

                    if (!usuarioExistente[0].estado) {
                        const error = new Error('La cuenta está desactivada');
                        error.status = 403;
                        throw error;
                    }

                    usuarioId = usuarioExistente[0].id;

                    // Si el correo no estaba verificado,
                    // invalidar la contraseña anterior
                    if (!usuarioExistente[0].correo_verificado) {
                        await tx`
                            UPDATE authentication.proveedores_autenticacion
                            SET password_hash = NULL
                            WHERE usuario_id = ${usuarioId}
                            AND proveedor = 'email'
                        `;
                    }

                } else {

                    // Crear usuario nuevo
                    const nuevoUsuario = await tx`
                        INSERT INTO authentication.usuarios
                        (nombre, correo, correo_verificado)
                        VALUES (${name}, ${correoFacebook}, false)
                        RETURNING id
                    `;

                    usuarioId = nuevoUsuario[0].id;
                }

                // Registrar proveedor Facebook
                await tx`
                    INSERT INTO authentication.proveedores_autenticacion
                    (usuario_id, proveedor, identificador_proveedor, password_hash)
                    VALUES (
                        ${usuarioId},
                        'facebook',
                        ${id},
                        NULL
                    )
                    ON CONFLICT DO NOTHING
                `;

                // Comprobar que la vinculación fue correcta
                const proveedorRegistrado = await tx`
                    SELECT usuario_id
                    FROM authentication.proveedores_autenticacion
                    WHERE proveedor = 'facebook'
                    AND identificador_proveedor = ${id}
                `;

                if (
                    proveedorRegistrado.length === 0 ||
                    String(proveedorRegistrado[0].usuario_id) !== String(usuarioId)
                ) {
                    const error = new Error(
                        'No fue posible vincular la cuenta de Facebook'
                    );

                    error.status = 409;
                    throw error;
                }
            }

            // Guardar código OAuth temporal
            await tx`
                INSERT INTO authentication.codigos_oauth
                (usuario_id, codigo_hash, expira_en)
                VALUES (${usuarioId}, ${codigoHash}, ${expiraEn})
            `;
        });

        // Redirigir a la aplicación
        return res.redirect(
            `${process.env.APP_REDIRECT_URL}?codigo=${codigoOAuth}`
        );

    } catch (error) {
        console.error('Error en el callback de Facebook:', error);

        if (error.status) {
            return res.status(error.status).json({
                error: error.message,
                detalles: []
            });
        }

        return res.status(500).json({
            error: 'Error durante la autenticación con Facebook',
            detalles: []
        });
    }
};








// Mostrar el resultado de la autenticación OAuth
const resultadoOAuth = (req, res) => {
    const { codigo } = req.query;

    // Validar el formato del código OAuth
    if (
        typeof codigo !== 'string' ||
        !/^[a-f0-9]{64}$/.test(codigo)
    ) {
        return res.status(400).json({
            error: 'El código de autenticación no es válido',
            detalles: []
        });
    }

    return res.status(200).send(`
        <h2>Autenticación completada</h2>
        <p>Código de autenticación:</p>
        <p>${codigo}</p>
        <p>Utiliza este código para obtener tu JWT.</p>
    `);
};







const intercambiarCodigoOAuth = async (req, res) => {
    try {
        const { codigo } = req.body;

        // Validar el formato del código OAuth
        if (
            typeof codigo !== 'string' ||
            !/^[a-f0-9]{64}$/.test(codigo)
        ) {
            return res.status(400).json({
                error: 'El código de autenticación no es válido',
                detalles: []
            });
        }

        // Generar el hash del código recibido
        const codigoHash = crypto
            .createHash('sha256')
            .update(codigo)
            .digest('hex');

        // Validar el código y consultar el usuario en una transacción
        const usuario = await sql.begin(async (tx) => {

            const resultadoCodigo = await tx`
                UPDATE authentication.codigos_oauth
                SET usado = true
                WHERE codigo_hash = ${codigoHash}
                AND usado = false
                AND expira_en > NOW()
                RETURNING usuario_id
            `;

            if (resultadoCodigo.length === 0) {
                return null;
            }

            const resultadoUsuario = await tx`
                SELECT id, correo, estado
                FROM authentication.usuarios
                WHERE id = ${resultadoCodigo[0].usuario_id}
            `;

            if (
                resultadoUsuario.length === 0 ||
                !resultadoUsuario[0].estado
            ) {
                const error = new Error(
                    'La cuenta de usuario no existe o está desactivada'
                );

                error.status = 401;
                throw error;
            }

            return resultadoUsuario[0];
        });

        if (!usuario) {
            return res.status(401).json({
                error: 'El código OAuth no es válido, ha expirado o ya fue utilizado',
                detalles: []
            });
        }

        // Generar el token JWT
        const token = jwt.sign(
            {
                id: usuario.id,
                correo: usuario.correo
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '1h',
                algorithm: 'HS256'
            }
        );

        return res.status(200).json({
            mensaje: 'Autenticación completada correctamente',
            token: token,
            usuario: {
                id: usuario.id,
                correo: usuario.correo
            }
        });

    } catch (error) {
        console.error('Error al intercambiar el código OAuth:', error);

        if (error.status) {
            return res.status(error.status).json({
                error: error.message,
                detalles: []
            });
        }

        return res.status(500).json({
            error: 'No se pudo completar la autenticación',
            detalles: []
        });
    }
};





// Probar el funcionamiento de la autenticación
const prueba = (req, res) => {
    return res.status(200).json({
        mensaje: 'El controlador de autenticación funciona correctamente',
        usuario: req.usuario
    });
};





const perfil = async (req, res) => {
    try {
        const { id } = req.usuario;

        // Buscar los datos del usuario mediante el modelo
        const usuario = await authModel.obtenerPerfil(id);

        if (!usuario) {
            return res.status(404).json({
                error: 'Usuario no encontrado',
                detalles: []
            });
        }

        return res.status(200).json({
            mensaje: 'Perfil del usuario obtenido correctamente',
            usuario: usuario
        });

    } catch (error) {
        console.error('Error al obtener el perfil:', error);

        return res.status(500).json({
            error: 'No se pudo obtener el perfil del usuario',
            detalles: []
        });
    }
};








const registrar = async (req, res) => {
    try {
        const { nombre, correo, password } = req.body;

        // Validar que los campos sean obligatorios
        if (!nombre || !correo || !password) {
            return res.status(400).json({
                error: 'El nombre, correo y la contraseña son obligatorios',
                detalles: []
            });
        }

        // Validar los tipos de datos
        if (
            typeof nombre !== 'string' ||
            typeof correo !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                error: 'Los datos recibidos no tienen un formato válido',
                detalles: []
            });
        }

        const nombreNormalizado = nombre.trim();
        const correoNormalizado = correo.trim().toLowerCase();

        // Validar el nombre
        if (nombreNormalizado.length === 0) {
            return res.status(400).json({
                error: 'El nombre no puede estar vacío',
                detalles: []
            });
        }

        if (nombreNormalizado.length > 100) {
            return res.status(400).json({
                error: 'El nombre no puede superar los 100 caracteres',
                detalles: []
            });
        }

        // Validar el correo
        const expresionesCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!expresionesCorreo.test(correoNormalizado)) {
            return res.status(400).json({
                error: 'El formato del correo electrónico no es válido',
                detalles: []
            });
        }

        // Validar la contraseña
        if (password.length < 8) {
            return res.status(400).json({
                error: 'La contraseña debe tener mínimo 8 caracteres',
                detalles: []
            });
        }

        const expresionPassword = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])\S+$/;

        if (!expresionPassword.test(password)) {
            return res.status(400).json({
                error: 'La contraseña debe contener una mayúscula, una minúscula y un número',
                detalles: []
            });
        }

        // Comprobar si el correo ya está registrado
        const usuarioExistente = await authModel.buscarUsuarioPorCorreo(
            correoNormalizado
        );

        if (usuarioExistente) {
            return res.status(409).json({
                error: 'Este correo ya está registrado',
                detalles: []
            });
        }

        // Generar el código de verificación
        const codigo = crypto.randomInt(100000, 1000000).toString();

        const codigoHash = await bcrypt.hash(codigo, 10);

        const expiraEn = new Date(Date.now() + 15 * 60 * 1000);

        // Generar el hash de la contraseña
        const passwordHash = await bcrypt.hash(password, 10);

        // Crear el usuario mediante el modelo
        const resultado = await authModel.crearUsuario(
            nombreNormalizado,
            correoNormalizado,
            passwordHash,
            codigoHash,
            expiraEn
        );

        // Enviar el código de verificación
        try {
            await enviarCodigo(correoNormalizado, codigo);
        } catch (error) {
            console.error('Error al enviar el correo:', error);

            return res.status(500).json({
                error: 'El usuario fue registrado, pero no se pudo enviar el código de verificación',
                detalles: []
            });
        }

        return res.status(201).json({
            mensaje: 'Usuario registrado correctamente',
            usuario: resultado
        });

    } catch (error) {
        console.error('Error al registrar usuario:', error);

        if (error.code === '23505') {
            return res.status(409).json({
                error: 'Este correo ya está registrado',
                detalles: []
            });
        }

        return res.status(500).json({
            error: 'No se pudo completar el registro del usuario',
            detalles: []
        });
    }
};









const verificarCorreo = async (req, res) => {
    try {
        const { correo, codigo } = req.body;

        if (
            typeof correo !== 'string' ||
            typeof codigo !== 'string'
        ) {
            return res.status(400).json({
                error: 'El correo y el código deben ser textos válidos',
                detalles: []
            });
        }

        const correoNormalizado = correo.trim().toLowerCase();

        if (!correoNormalizado || !codigo) {
            return res.status(400).json({
                error: 'El correo y el código son obligatorios',
                detalles: []
            });
        }

        if (!/^\d{6}$/.test(codigo)) {
            return res.status(400).json({
                error: 'El código debe contener seis números',
                detalles: []
            });
        }

        const resultado = await sql.begin(async (tx) => {

            const usuario = await tx`
                SELECT id
                FROM authentication.usuarios
                WHERE correo = ${correoNormalizado}
            `;

            if (usuario.length === 0) {
                return {
                    error: 'No existe un usuario con ese correo',
                    status: 404
                };
            }

            const verificacion = await tx`
                SELECT token_hash, expira_en, intentos, usado
                FROM authentication.verificaciones_correo
                WHERE usuario_id = ${usuario[0].id}
                FOR UPDATE
            `;

            if (verificacion.length === 0) {
                return {
                    error: 'No se encontró un código de verificación',
                    status: 404
                };
            }

            if (verificacion[0].usado) {
                return {
                    error: 'El código ya ha sido utilizado',
                    status: 400
                };
            }

            if (verificacion[0].intentos >= 5) {
                return {
                    error: 'Has superado el límite de intentos',
                    status: 400
                };
            }

            if (new Date() > new Date(verificacion[0].expira_en)) {
                return {
                    error: 'El código de verificación ha vencido',
                    status: 400
                };
            }

            const codigoValido = await bcrypt.compare(
                codigo,
                verificacion[0].token_hash
            );

            if (!codigoValido) {
                await tx`
                    UPDATE authentication.verificaciones_correo
                    SET intentos = intentos + 1
                    WHERE usuario_id = ${usuario[0].id}
                `;

                return {
                    error: 'El código de verificación es incorrecto',
                    status: 400
                };
            }

            await tx`
                UPDATE authentication.verificaciones_correo
                SET usado = true
                WHERE usuario_id = ${usuario[0].id}
            `;

            await tx`
                UPDATE authentication.usuarios
                SET correo_verificado = true
                WHERE id = ${usuario[0].id}
            `;

            return { correcto: true };
        });

        if (resultado.error) {
            return res.status(resultado.status).json({
                error: resultado.error,
                detalles: []
            });
        }

        return res.status(200).json({
            mensaje: 'Correo verificado correctamente'
        });

    } catch (error) {
        console.error('Error al verificar el correo:', error);

        return res.status(500).json({
            error: 'No se pudo verificar el correo electrónico',
            detalles: []
        });
    }
};





const reenviarCodigo = async (req, res) => {
    try {
        const { correo } = req.body;

        if (typeof correo !== 'string' || !correo.trim()) {
            return res.status(400).json({
                error: 'El correo es obligatorio y debe ser válido',
                detalles: []
            });
        }

        const correoNormalizado = correo.trim().toLowerCase();

        // Buscar el usuario
        const usuario = await sql`
            SELECT id, correo_verificado
            FROM authentication.usuarios
            WHERE correo = ${correoNormalizado}
        `;

        if (usuario.length === 0) {
            return res.status(404).json({
                error: 'Usuario no encontrado',
                detalles: []
            });
        }

        if (usuario[0].correo_verificado) {
            return res.status(400).json({
                error: 'El correo ya ha sido verificado',
                detalles: []
            });
        }

        // Generar un nuevo código
        const codigo = crypto.randomInt(100000, 1000000).toString();

        const codigoHash = await bcrypt.hash(codigo, 10);

        const expiraEn = new Date(Date.now() + 15 * 60 * 1000);

        // Actualizar el registro de verificación
        const resultado = await sql`
            UPDATE authentication.verificaciones_correo
            SET token_hash = ${codigoHash},
                expira_en = ${expiraEn},
                intentos = 0,
                usado = false,
                ultimo_reenvio = NOW()
            WHERE usuario_id = ${usuario[0].id}
            AND (
                ultimo_reenvio IS NULL
                OR ultimo_reenvio <= NOW() - INTERVAL '60 seconds'
            )
            RETURNING usuario_id
        `;

        if (resultado.length === 0) {
            return res.status(429).json({
                error: 'Debes esperar 60 segundos antes de solicitar otro código',
                detalles: []
            });
        }

        // Enviar el nuevo código
        await enviarCodigo(correoNormalizado, codigo);

        return res.status(200).json({
            mensaje: 'Se ha enviado un nuevo código de verificación'
        });

    } catch (error) {
        console.error('Error al reenviar el código:', error);

        return res.status(500).json({
            error: 'No se pudo enviar el nuevo código de verificación',
            detalles: []
        });
    }
};











const login = async (req, res) => {
    try {
        const { correo, password } = req.body;

        if (
            typeof correo !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                error: 'El correo y la contraseña deben ser válidos',
                detalles: []
            });
        }

        const correoNormalizado = correo.trim().toLowerCase();

        if (!correoNormalizado || !password) {
            return res.status(400).json({
                error: 'El correo y la contraseña son obligatorios',
                detalles: []
            });
        }

        // Buscar el usuario mediante el modelo
        const usuario = await authModel.obtenerUsuarioLogin(
            correoNormalizado
        );

        if (!usuario) {
            return res.status(401).json({
                error: 'Credenciales incorrectas',
                detalles: []
            });
        }

        if (!usuario.correo_verificado) {
            return res.status(403).json({
                error: 'Debes verificar tu correo antes de iniciar sesión',
                detalles: []
            });
        }

        if (!usuario.estado) {
            return res.status(403).json({
                error: 'Tu cuenta se encuentra desactivada',
                detalles: []
            });
        }

        // Buscar el proveedor de autenticación mediante el modelo
        const proveedor = await authModel.obtenerProveedorEmail(
            usuario.id
        );

        if (!proveedor || !proveedor.password_hash) {
            return res.status(401).json({
                error: 'Credenciales incorrectas',
                detalles: []
            });
        }

        // Comparar la contraseña
        const passwordValido = await bcrypt.compare(
            password,
            proveedor.password_hash
        );

        if (!passwordValido) {
            return res.status(401).json({
                error: 'Credenciales incorrectas',
                detalles: []
            });
        }

        // Generar el token JWT
        const token = jwt.sign(
            {
                id: usuario.id,
                correo: usuario.correo
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '1h',
                algorithm: 'HS256'
            }
        );

        return res.status(200).json({
            mensaje: 'Inicio de sesión exitoso',
            token: token,
            usuario: {
                id: usuario.id,
                correo: usuario.correo
            }
        });

    } catch (error) {
        console.error('Error al iniciar sesión:', error);

        return res.status(500).json({
            error: 'No se pudo iniciar sesión',
            detalles: []
        });
    }
};






    module.exports = {
        prueba,
        registrar,
        verificarCorreo,
        reenviarCodigo,
        login,
        perfil,
        iniciarSesionGoogle,
        callbackGoogle,
        resultadoOAuth,
        intercambiarCodigoOAuth,
        iniciarSesionFacebook,
        callbackFacebook
    };
