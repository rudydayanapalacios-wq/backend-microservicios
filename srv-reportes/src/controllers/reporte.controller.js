const PDFDocument = require('pdfkit');
const {
    obtenerUsuarios,
    obtenerUsuarioPorId
} = require('../services/gestion.service');

// Generar reporte de personas en PDF
const generarReportePersonas = async (req, res) => {
    try {
        const autorizacion = req.headers.authorization;

        if (!autorizacion?.startsWith('Bearer ') || !autorizacion.slice(7).trim()) {
            return res.status(401).json({
                error: 'Token de autenticación requerido',
                detalles: []
            });
        }

        // Gestión valida el token antes de devolver cualquier dato. Reportes
        // lo reenvía allí para evitar depender de una segunda copia de JWT_SECRET.
        const token = autorizacion.slice(7).trim();

        // Obtener todas las personas activas
        const usuarios = await obtenerUsuarios(token);

        // Obtener teléfonos y perfiles sociales
        const personas = await Promise.all(
            usuarios.map(async (usuario) => {
                return await obtenerUsuarioPorId(usuario.id, token);
            })
        );

        // Crear documento PDF
        const documento = new PDFDocument({
            size: 'A4',
            margins: {
                top: 40,
                bottom: 55,
                left: 45,
                right: 45
            },
            bufferPages: true
        });

        const pdfBuffer = await new Promise((resolve, reject) => {
            const fragmentos = [];
            documento.on('data', fragmento => fragmentos.push(fragmento));
            documento.on('end', () => resolve(Buffer.concat(fragmentos)));
            documento.on('error', reject);

        // Título
        documento
            .font('Helvetica-Bold')
            .fontSize(18)
            .text('REPORTE DE PERSONAS', { align: 'center' });

        documento.moveDown(0.8);

        // Información general
        documento.font('Helvetica').fontSize(9);

        documento.text(`Fecha y hora: ${new Date().toLocaleString('es-CO')}`);
        const correoSolicitante = req.usuario?.correo || 'Usuario autenticado';
        documento.text(`Solicitado por: ${correoSolicitante}`);
        documento.text(`Total de personas activas: ${personas.length}`);

        documento.moveDown(1);

        // Mostrar mensaje si no existen personas
        if (personas.length === 0) {
            documento
                .fontSize(12)
                .text('Sin registros', { align: 'center' });
        }

        // Información de cada persona
        personas.forEach((persona, indice) => {

            // Formatear fecha de nacimiento
            const fechaNacimiento = persona.fecha_nacimiento
                ? new Date(persona.fecha_nacimiento).toLocaleDateString('es-CO', {
                    timeZone: 'UTC'
                })
                : 'No registrada';

            console.log('FECHA ORIGINAL:', persona.fecha_nacimiento);
            console.log('FECHA CONVERTIDA:', fechaNacimiento);

            // Obtener teléfonos
            const telefonos = persona.telefonos?.length
                ? persona.telefonos.map(
                    telefono => `- ${telefono.numero} (${telefono.tipo})`
                )
                : ['Sin teléfonos registrados'];

            // Obtener perfiles sociales
            const perfiles = persona.perfiles_sociales?.length
                ? persona.perfiles_sociales.map(
                    perfil => `- ${perfil.nombre_red}: ${perfil.url}`
                )
                : ['Sin perfiles sociales registrados'];

            // Calcular la altura necesaria para mostrar la persona
            const contenido = [
                `Fecha de nacimiento: ${fechaNacimiento}`,
                `Edad: ${persona.edad ?? 'No registrada'}`,
                `Ciudad: ${persona.ciudad || 'No registrada'}`,
                'Teléfonos:',
                ...telefonos,
                'Perfiles sociales:',
                ...perfiles
            ].join('\n');

            documento.font('Helvetica').fontSize(9);

            const altura = documento.heightOfString(contenido, {
                width: 505,
                lineGap: 2
            });

            // Evitar que una persona quede dividida entre páginas
            if (documento.y + altura + 65 > 745) {
                documento.addPage();
            }

            // Nombre de la persona
            documento
                .font('Helvetica-Bold')
                .fontSize(11)
                .text(`${indice + 1}. ${persona.nombre}`);

            documento.font('Helvetica').fontSize(9);

            documento.text(`Fecha de nacimiento: ${fechaNacimiento}`);
            documento.text(`Edad: ${persona.edad ?? 'No registrada'}`);
            documento.text(`Ciudad: ${persona.ciudad || 'No registrada'}`);

            documento.moveDown(0.2);

            // Teléfonos
            documento.font('Helvetica-Bold').text('Teléfonos:');
            documento.font('Helvetica');

            telefonos.forEach((telefono) => {
                documento.text(telefono);
            });

            documento.moveDown(0.2);

            // Perfiles sociales
            documento.font('Helvetica-Bold').text('Perfiles sociales:');
            documento.font('Helvetica');

            perfiles.forEach((perfil) => {
                documento.text(perfil);
            });

            documento.moveDown(0.4);

            // Separador entre personas
            documento
                .moveTo(45, documento.y)
                .lineTo(550, documento.y)
                .stroke();

            documento.moveDown(0.4);
        });

        // Numeración de páginas
        const rangoPaginas = documento.bufferedPageRange();

        for (
            let pagina = rangoPaginas.start;
            pagina < rangoPaginas.start + rangoPaginas.count;
            pagina++
        ) {
            documento.switchToPage(pagina);

            documento
                .font('Helvetica')
                .fontSize(8)
                .text(
                    `Página ${pagina + 1} de ${rangoPaginas.count}`,
                    45,
                    780,
                    {
                        align: 'center',
                        width: 505
                    }
                );
        }

        documento.end();
        });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
            'Content-Disposition',
            'attachment; filename=reporte_personas.pdf'
        );
        res.setHeader('Content-Length', pdfBuffer.length);

        return res.status(200).send(pdfBuffer);

    } catch (error) {
        console.error('Error al generar el reporte:', error);

        if (!res.headersSent) {
            res.status(error.status || 500).json({
                error: error.message || 'No fue posible generar el reporte',
                detalles: []
            });
        }
    }
};

module.exports = {
    generarReportePersonas
};
