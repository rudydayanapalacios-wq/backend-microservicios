const sql = require('../config/database');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const {enviarCodigo} = require('../services/email.service');
const clienteGoogle = require('../config/google');

const iniciarSesionGoogle = async (req, res) => {
    try {
        // Generar un estado aleatorio
        const estado = crypto.randomBytes(32).toString('hex');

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

        // Generar la dirección de autenticación de Google
        const urlGoogle = clienteGoogle.generateAuthUrl({
            access_type: 'offline',
            scope: ['openid', 'email', 'profile'],
            state: estado
        });

        // Redirigir al usuario a Google
        return res.redirect(urlGoogle);

    } catch (error) {
        console.error('Error al iniciar sesión con Google:', error);

        return res.status(500).json({
            error: 'No se pudo iniciar la autenticación con Google'
        });
    }
};

const callbackGoogle = async (req, res) => {
    try {
        const { code, state } = req.query;

        if (!code || !state) {
            return res.status(400).json({
                error: 'La autenticación con Google fue cancelada o no se recibió la información necesaria'
            });
        }

        // Generar el hash del estado recibido
        const estadoHash = crypto
            .createHash('sha256')
            .update(state)
            .digest('hex');

            // Buscar el estado en la base de datos
i

    } catch (error) {
        console.error('Error en el callback de Google:', error);

        return res.status(500).json({
            error: 'Error durante la autenticación con Google'
        });
    }
};

const prueba = (req, res) => {
    res.json({
        mensaje: 'El controlador de autenticación funciona correctamente',
        usuario: req.usuario
    });
};

const perfil = async (req, res) => {  
    const { id } = req.usuario;

    const usuario = await sql`
        SELECT id, correo, correo_verificado, estado
        FROM authentication.usuarios
        WHERE id = ${id}
    `;

    if (usuario.length === 0) {
        return res.status(404).json({
            error: 'Usuario no encontrado'
        });
    }

    return res.status(200).json({
        mensaje: 'Perfil del usuario obtenido correctamente',
        usuario: usuario[0]
    });

};


const registrar= async (req,res)=>{
    const {nombre, correo, password} = req.body;
    const nombreNormalizado = nombre?.trim();
    const correoNormalizado = correo?.trim().toLowerCase();


    if(!nombre || !correo || !password){
        return res.status(400).json({
            error:'El nombre, correo y la contraseña son obligatorios'
        });
    }

    if(nombreNormalizado.length > 100){
        return res.status(400).json({
            error: 'El nombre no puede superar los 100 caracteres'
        });
    }


    if(nombreNormalizado.length === 0){
        return res.status(400).json({
            error: 'El nombre no puede estar vacío'
        });
    }

    const expresionesCorreo=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!expresionesCorreo.test(correoNormalizado)) {
        return res.status(400).json({
            error:'El formato del correo electrónico no es válido'
        });
    }
    
    if(password.length < 8){
        return res.status(400).json({
            error:'La contraseña debe tener mínimo 8 caracteres' 
        });
    }


    const expresionPassword = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])\S+$/;

    if (!expresionPassword.test(password)) {
        return res.status(400).json({
            error: 'La contraseña debe contener una mayúscula, una minúscula y un número'
        });
    }

    
    const usuarioExistente = await sql`
    SELECT id, correo
    FROM authentication.usuarios
    WHERE correo = ${correoNormalizado}
    `;
    
    if (usuarioExistente.length > 0) {
        return res.status(409).json({
            error: 'Este correo ya está registrado'
        });
    }

    const codigo = crypto.randomInt(100000,1000000).toString();
    const codigoHash = await bcrypt.hash(codigo, 10);
    const expiraEn = new Date(Date.now() + 15 * 60 * 1000); 

    const resultado = await sql.begin(async (sql) => {
        const passwordHash = await bcrypt.hash(password, 10);

        const usuarioNuevo = await sql`
            INSERT INTO authentication.usuarios (nombre, correo)
            VALUES (${nombreNormalizado}, ${correoNormalizado})
            RETURNING id, nombre, correo
        `;

        
    await sql`
        INSERT INTO authentication.proveedores_autenticacion
        (usuario_id, proveedor, password_hash)
        VALUES (${usuarioNuevo[0].id}, 'email', ${passwordHash})
    `;

    await sql`
    INSERT INTO authentication.verificaciones_correo
    (usuario_id, token_hash, expira_en)
    VALUES (${usuarioNuevo[0].id}, ${codigoHash}, ${expiraEn})
    `;

    return usuarioNuevo[0];

    });

    try {
        await enviarCodigo(correoNormalizado, codigo);
    } catch (error) {
        console.error('Error al enviar el correo:', error);

        return res.status(500).json({
            error: 'El usuario fue registrado, pero no se pudo enviar el código de verificación'
        });
    }



    res.status(201).json({
        mensaje: 'Usuario registrado correctamente',
        usuario: resultado
    });    

}




const verificarCorreo = async (req, res) => {
    
    const { correo, codigo } = req.body;
    const correoNormalizado = correo?.trim().toLowerCase();

    if(!correo || !codigo) {
        return res.status(400).json({
            error: 'El correo y el código son obligatorios'
        });
    }

    const usuario = await sql`
    SELECT id
    FROM authentication.usuarios
    WHERE correo = ${correoNormalizado}
    `;

    if (usuario.length === 0){
        return res.status(404).json({
            error: 'No existe un usurio con ese correo'
        });
    }

    const verificacion = await sql `
    SELECT token_hash, expira_en, intentos, usado
    FROM authentication.verificaciones_correo
    WHERE usuario_id = ${usuario[0].id}
    `
    if (verificacion.length === 0) {
    return res.status(404).json({
        error: 'No se encontró un código de verificación'
    });
    }

    if(verificacion[0].usado) {
        return res.status(400).json({
            error: 'El código de verificación ya ha sido utilizado'
        });
    }

    if (verificacion[0].intentos >= 5) {
    return res.status(400).json({
        error: 'Has superado el límite de intentos'
    });
    }

    if (new Date() > new Date(verificacion[0].expira_en)) {
        return res.status(400).json({
            error:'El código de verificación ha vencido'
        })

    }

    const codigoValido = await bcrypt.compare(
        codigo,
        verificacion[0].token_hash
    )

    if (!codigoValido) {

        await sql`
            UPDATE authentication.verificaciones_correo
            SET intentos = intentos + 1
            WHERE usuario_id = ${usuario[0].id}
        `;

        return res.status(400).json({
            error: 'El código de verificación es incorrecto'
        });
    }

    await sql`
    UPDATE authentication.verificaciones_correo
    SET usado = true
    WHERE usuario_id = ${usuario[0].id}
    `;

    await sql`
    UPDATE authentication.usuarios
    SET correo_verificado = true
    WHERE id = ${usuario[0].id}
    `;

    return res.status(200).json({
    mensaje: 'Correo verificado correctamente'
    });

};

const reenviarCodigo = async (req, res) => {

    const { correo } = req.body;
    const correoNormalizado = correo?.trim().toLowerCase();

    if (!correo) {
        return res.status(400).json({
            error: 'El correo es obligatorio'
        });
    }

    const usuario = await sql`
        SELECT id, correo_verificado
        FROM authentication.usuarios
        WHERE correo = ${correoNormalizado}
    `;

    if (usuario.length === 0) {
        return res.status(404).json({
            error: 'Usuario no encontrado'
        });
    }

    if (usuario[0].correo_verificado) {
        return res.status(400).json({
            error: 'El correo ya ha sido verificado'
        });
    }

    const ultimoReenvio = await sql`
        SELECT ultimo_reenvio
        FROM authentication.verificaciones_correo
        WHERE usuario_id = ${usuario[0].id}
    `;

    if (ultimoReenvio[0].ultimo_reenvio) {

    const tiempoTranscurrido = Date.now() - new Date(ultimoReenvio[0].ultimo_reenvio).getTime();

    if (tiempoTranscurrido < 60000) {
            return res.status(429).json({
                error: 'Debes esperar 60 segundos antes de solicitar otro código'
            });
        }

    }

    const codigo = crypto.randomInt(100000, 1000000).toString();
    const codigoHash = await bcrypt.hash(codigo, 10);
    const expiraEn = new Date(Date.now() + 15 * 60 * 1000);

    await sql`
        UPDATE authentication.verificaciones_correo
        SET token_hash = ${codigoHash},
            expira_en = ${expiraEn},
            intentos = 0,
            usado = false
            ultimo_reenvio = NOW()
        WHERE usuario_id = ${usuario[0].id}
    `;

    try {
        await enviarCodigo(correoNormalizado, codigo);
    } catch (error) {
        console.error('Error al enviar el correo:', error);

        return res.status(500).json({
            error: 'No se pudo enviar el nuevo código de verificación'
        });
    }

    return res.status(200).json({
        mensaje: 'Se ha enviado un nuevo código de verificación'
    });

};


const login = async ( req, res) => {
    const { correo, password } = req.body;
    const correoNormalizado = correo?.trim().toLowerCase();

    if (!correo || !password) {
        return res.status(400).json({
            error: 'El correo y la contraseña son obligatorios'
        });
    }

    const usuario = await sql`
        SELECT id, correo, correo_verificado, estado
        FROM authentication.usuarios
        WHERE correo = ${correoNormalizado}
    `;

    if (usuario.length === 0) {
        return res.status(404).json({
            error: 'Usuario no encontrado'
      });
    }

    if (!usuario[0].correo_verificado) {
        return res.status(403).json({
            error: 'Debes verificar tu correo antes de iniciar sesión'
        });
    }

    if (!usuario[0].estado) {
        return res.status(403).json({
            error: 'Tu cuenta se encuentra desactivada'
        });
    }

    const proveedor = await sql`
        SELECT password_hash
        FROM authentication.proveedores_autenticacion
        WHERE usuario_id = ${usuario[0].id}
        AND proveedor = 'email'
    `;

    if (proveedor.length === 0) {
        return res.status(401).json({
            error: 'Credenciales incorrectas'
        });
    }

    const passwordValido = await bcrypt.compare(
        password,
        proveedor[0].password_hash
    );

    if (!passwordValido) {
        return res.status(401).json({
            error: 'Credenciales incorrectas'
        });
    }


    const token = jwt.sign(
        {
            id: usuario[0].id,
            correo: usuario[0].correo
        },
        process.env.JWT_SECRET,
        {
            expiresIn: '1h'
        }
    );


    return res.status(200).json({
        mensaje: 'Inicio de sesión exitoso',
        token: token,
        usuario: {
            id: usuario[0].id,
            correo: usuario[0].correo
        }
    });


 }

module.exports = {
    prueba,
    registrar,
    verificarCorreo,
    reenviarCodigo,
    login,
    perfil,
    iniciarSesionGoogle
};