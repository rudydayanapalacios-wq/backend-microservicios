# Backend - Gestión de Personal

## 1. Descripción del proyecto

Backend desarrollado con Node.js y Express mediante una arquitectura de microservicios para administrar la información del personal de una organización.

El sistema permite registrar personas, administrar sus teléfonos y perfiles en redes sociales, gestionar la autenticación de usuarios y generar reportes en formato PDF.

La autenticación permite ingresar mediante correo electrónico y contraseña con verificación por EmailJS, Google OAuth 2.0 y Facebook OAuth 2.0.

La solución está organizada en tres microservicios independientes:

- Microservicio de autenticación.
- Microservicio de gestión de personal.
- Microservicio de reportes.

La base de datos utiliza PostgreSQL alojado en Supabase. Los servicios utilizan JWT para proteger las operaciones.

## 2. Arquitectura del sistema

### Diagrama de arquitectura

    CLIENTE
    React Native / Postman
             |
             |
    MICROservicio de AUTENTICACIÓN
             Puerto 3001
             |
          Genera JWT
             |
       ---------------------
       |                   |
       |                   |
    MICROservicio       MICROservicio
     DE GESTIÓN          DE REPORTES
     Puerto 3000          Puerto 3002
       |                   |
       |                   |
    Supabase           HTTPS + JWT
       |                   |
    PostgreSQL         Solicitud de datos
                           |
                     MICROservicio
                       DE GESTIÓN
                           |
                     Generación PDF

    PROVEEDORES EXTERNOS
    Google / Facebook / EmailJS

    SUPABASE
    Esquema authentication
    Esquema personal_management

### Funcionamiento

1. El usuario inicia sesión mediante el microservicio de autenticación.
2. El microservicio verifica las credenciales y genera un JWT.
3. El cliente envía el token mediante el encabezado Authorization: Bearer.
4. Gestión de personal verifica el token antes de permitir operaciones protegidas.
5. Reportes verifica el token y solicita los datos a Gestión mediante HTTPS.
6. Reportes genera y entrega el documento PDF.

Los tres microservicios utilizan la misma variable JWT_SECRET.

El microservicio de reportes no tiene conexión directa con la base de datos. Obtiene la información mediante el microservicio de gestión.

## 3. Microservicios

| Microservicio | Rama | Puerto local | Base de datos |
|---|---|---:|---|
| Autenticación | srv-autenticacion | 3001 | authentication |
| Gestión de personal | srv-gestion | 3000 | personal_management |
| Reportes | srv-reportes | 3002 | No tiene conexión directa |

### 3.1 Microservicio de autenticación

**Nombre:** srv-autenticacion

**Puerto:** 3001

**Rama:** srv-autenticacion

**URL de producción:**

https://srv-autenticacion-gu3v.onrender.com

Responsable del registro de cuentas, verificación del correo electrónico, inicio de sesión y autenticación mediante proveedores externos.

#### Funcionalidades

- Registro de usuarios mediante correo y contraseña.
- Verificación del correo electrónico mediante EmailJS.
- Reenvío del código de verificación.
- Inicio de sesión con correo y contraseña.
- Autenticación mediante Google OAuth 2.0.
- Autenticación mediante Facebook OAuth 2.0.
- Generación de códigos OAuth de un solo uso.
- Generación y validación de JWT.
- Consulta del perfil de la cuenta autenticada.

#### Tecnologías

- Node.js.
- Express.
- PostgreSQL.
- postgres.
- bcrypt.
- jsonwebtoken.
- @emailjs/nodejs.
- google-auth-library.
- dotenv.

#### Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| POST | /api/auth/registro | Registrar una cuenta |
| POST | /api/auth/login | Iniciar sesión |
| POST | /api/auth/verificar-correo | Verificar el correo |
| POST | /api/auth/reenviar-codigo | Reenviar código de verificación |
| GET | /api/auth/google | Iniciar autenticación con Google |
| GET | /api/auth/google/callback | Retorno de Google |
| GET | /api/auth/facebook | Iniciar autenticación con Facebook |
| GET | /api/auth/facebook/callback | Retorno de Facebook |
| GET | /api/auth/oauth/resultado | Recibir resultado OAuth |
| POST | /api/auth/oauth/token | Intercambiar código por JWT |
| GET | /api/auth/perfil | Consultar perfil autenticado |
| GET | / | Comprobar estado del servicio |

Las rutas protegidas requieren un JWT válido.

### 3.2 Microservicio de gestión de personal

**Nombre:** srv-gestion

**Puerto:** 3000

**Rama:** srv-gestion

**URL de producción:**

https://srv-gestion-lxs8.onrender.com

Responsable de administrar la información de las personas registradas, sus teléfonos, redes sociales y perfiles sociales.

#### Tablas utilizadas

- usuarios.
- telefonos.
- redes_sociales.
- perfiles_sociales.

#### Funcionalidades

- Crear, consultar, actualizar y eliminar personas.
- Registrar y administrar teléfonos.
- Registrar y administrar redes sociales.
- Registrar y administrar perfiles sociales.
- Consultar información relacionada con las personas.
- Calcular la edad a partir de la fecha de nacimiento.
- Aplicar eliminación lógica mediante el campo estado.

#### Tecnologías

- Node.js.
- Express.
- PostgreSQL.
- postgres.
- jsonwebtoken.
- dotenv.

#### Endpoints

Las operaciones protegidas requieren autenticación mediante JWT.

| Método | Ruta | Descripción |
|---|---|---|
| GET | /api/gestion/usuarios | Consultar personas |
| GET | /api/gestion/usuarios/:id | Consultar persona por ID |
| POST | /api/gestion/usuarios | Registrar persona |
| PUT | /api/gestion/usuarios/:id | Actualizar persona |
| DELETE | /api/gestion/usuarios/:id | Eliminar persona |
| GET | /api/gestion/telefonos | Consultar teléfonos |
| GET | /api/gestion/telefonos/usuario/:usuarioId | Consultar teléfonos por persona |
| POST | /api/gestion/telefonos | Registrar teléfono |
| PUT | /api/gestion/telefonos/:id | Actualizar teléfono |
| DELETE | /api/gestion/telefonos/:id | Eliminar teléfono |
| GET | /api/gestion/redes-sociales | Consultar redes sociales |
| POST | /api/gestion/redes-sociales | Registrar red social |
| PUT | /api/gestion/redes-sociales/:id | Actualizar red social |
| DELETE | /api/gestion/redes-sociales/:id | Eliminar red social |
| GET | /api/gestion/perfiles-sociales | Consultar perfiles sociales |
| GET | /api/gestion/perfiles-sociales/usuario/:usuarioId | Consultar perfiles por persona |
| POST | /api/gestion/perfiles-sociales | Registrar perfil social |
| PUT | /api/gestion/perfiles-sociales/:redSocialId/:usuarioId | Actualizar perfil social |
| DELETE | /api/gestion/perfiles-sociales/:redSocialId/:usuarioId | Eliminar perfil social |
| GET | / | Comprobar estado del servicio |

#### Reglas de negocio

- La eliminación de personas es lógica mediante el campo estado.
- Los listados deben mostrar únicamente personas activas.
- La edad se calcula en el servidor.
- La fecha de nacimiento no puede ser futura.
- Los tipos de teléfono permitidos son Celular, Fijo, Trabajo y Otro.
- No se permiten perfiles duplicados para una misma persona y red social.
- No se permite eliminar una red social que tenga perfiles asociados.
- Las consultas SQL utilizan parámetros.

### 3.3 Microservicio de reportes

**Nombre:** srv-reportes

**Puerto:** 3002

**Rama:** srv-reportes

**URL de producción:**

https://srv-reportes-1ftb.onrender.com

Responsable de generar reportes del personal en formato PDF.

#### Funcionalidades

- Verificar el JWT recibido.
- Solicitar información al microservicio de gestión mediante HTTPS.
- Reenviar el token del usuario en la comunicación entre servicios.
- Generar documentos PDF utilizando PDFKit.
- Entregar el archivo generado para su descarga.

#### Tecnologías

- Node.js.
- Express.
- jsonwebtoken.
- PDFKit.
- dotenv.

#### Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | /api/reportes/personas | Generar y descargar reporte PDF |
| GET | / | Comprobar estado del servicio |

El microservicio no tiene conexión directa con Supabase. Obtiene la información mediante el microservicio de gestión.

## 4. Tecnologías utilizadas

| Tecnología | Uso |
|---|---|
| Node.js | Entorno de ejecución |
| Express | Desarrollo de API REST |
| PostgreSQL | Sistema de gestión de base de datos |
| Supabase | Alojamiento de PostgreSQL |
| JWT | Autenticación y autorización |
| bcrypt | Protección de contraseñas |
| EmailJS | Envío de correos de verificación |
| Google OAuth 2.0 | Autenticación con Google |
| Facebook OAuth 2.0 | Autenticación con Facebook |
| PDFKit | Generación de documentos PDF |
| Git | Control de versiones |
| GitHub | Almacenamiento del repositorio |
| Render | Despliegue de microservicios |

## 5. Patrones de diseño

El proyecto utiliza patrones de diseño para organizar responsabilidades y facilitar el mantenimiento del código.

| Patrón | Aplicación | Descripción |
|---|---|---|
| Strategy | Autenticación OAuth | Permite manejar diferentes proveedores de autenticación mediante estrategias independientes. |
| Factory Method | Creación de estrategias OAuth | Centraliza la selección de la estrategia según el proveedor. |
| Repository | Acceso a datos | Separa las operaciones de acceso a la base de datos de los controladores y la lógica de negocio. |

## 6. Base de datos

La base de datos utiliza PostgreSQL alojado en Supabase.

Se utilizan dos esquemas independientes.

### 6.1 Esquema authentication

Almacena la información relacionada con las cuentas y la autenticación.

Tablas:

- usuarios.
- proveedores_autenticacion.
- verificaciones_correo.
- estados_oauth.
- codigos_oauth.

### 6.2 Esquema personal_management

Almacena la información relacionada con la gestión del personal.

Tablas:

- usuarios.
- telefonos.
- redes_sociales.
- perfiles_sociales.

Los microservicios utilizan el esquema que les corresponde.

Los scripts SQL se encuentran en:

    parametrization/

Archivos:

- authentication.sql
- gestion.sql

## 7. Instalación y ejecución local

### Requisitos previos

- Node.js.
- npm.
- Git.
- Cuenta de Supabase.
- Credenciales de Google OAuth.
- Credenciales de Facebook OAuth.
- Cuenta de EmailJS.

### 7.1 Obtener el repositorio

Clonar el repositorio:

    git clone https://github.com/rudydayanapalacios-wq/backend-microservicios.git

Ingresar a la carpeta:

    cd backend-microservicios

Cada microservicio se encuentra en su propia rama.

### 7.2 Ejecutar autenticación

Cambiar a la rama:

    git switch srv-autenticacion

Instalar dependencias:

    npm install

Crear el archivo .env tomando como referencia .env.example.

Configurar las variables de entorno.

Ejecutar:

    npm start

Puerto local: 3001.

### 7.3 Ejecutar gestión

Cambiar a la rama:

    git switch srv-gestion

Ingresar a la carpeta del servicio:

    cd srv-gestion

Instalar dependencias:

    npm install

Crear el archivo .env tomando como referencia .env.example.

Configurar las variables de entorno.

Ejecutar:

    npm start

Puerto local: 3000.

### 7.4 Ejecutar reportes

Cambiar a la rama:

    git switch srv-reportes

Ingresar a la carpeta del servicio:

    cd srv-reportes

Instalar dependencias:

    npm install

Crear el archivo .env tomando como referencia .env.example.

Configurar las variables de entorno.

Ejecutar:

    npm start

Puerto local: 3002.

## 8. Variables de entorno

Las credenciales y los secretos se administran mediante variables de entorno.

Los archivos .env contienen información privada y no deben publicarse en GitHub.

### 8.1 Autenticación

| Variable | Descripción |
|---|---|
| PORT | Puerto del servicio |
| DB_HOST | Host de PostgreSQL |
| DB_PORT | Puerto de PostgreSQL |
| DB_NAME | Nombre de la base de datos |
| DB_USER | Usuario de PostgreSQL |
| DB_PASSWORD | Contraseña de PostgreSQL |
| JWT_SECRET | Clave para firmar los JWT |
| JWT_EXPIRES_IN | Tiempo de expiración del JWT |
| EMAILJS_SERVICE_ID | Identificador del servicio EmailJS |
| EMAILJS_TEMPLATE_ID | Identificador de la plantilla EmailJS |
| EMAILJS_PUBLIC_KEY | Clave pública de EmailJS |
| EMAILJS_PRIVATE_KEY | Clave privada de EmailJS |
| GOOGLE_CLIENT_ID | Identificador del cliente de Google |
| GOOGLE_CLIENT_SECRET | Secreto del cliente de Google |
| GOOGLE_REDIRECT_URI | Dirección de retorno de Google |
| FACEBOOK_CLIENT_ID | Identificador de la aplicación de Facebook |
| FACEBOOK_CLIENT_SECRET | Secreto de la aplicación de Facebook |
| FACEBOOK_REDIRECT_URI | Dirección de retorno de Facebook |
| APP_REDIRECT_URL | Dirección de retorno después de OAuth |

### 8.2 Gestión

| Variable | Descripción |
|---|---|
| PORT | Puerto del servicio |
| DB_HOST | Host de PostgreSQL |
| DB_PORT | Puerto de PostgreSQL |
| DB_NAME | Nombre de la base de datos |
| DB_USER | Usuario de PostgreSQL |
| DB_PASSWORD | Contraseña de PostgreSQL |
| JWT_SECRET | Clave compartida para verificar JWT |

### 8.3 Reportes

| Variable | Descripción |
|---|---|
| PORT | Puerto del servicio |
| JWT_SECRET | Clave compartida para verificar JWT |
| GESTION_URL | Dirección del microservicio de gestión |

Los tres microservicios deben utilizar el mismo valor para JWT_SECRET.

## 9. Configuración de proveedores externos

### 9.1 Google OAuth 2.0

Se utilizan credenciales OAuth 2.0 creadas en Google Cloud Console.

Se configuran:

- Identificador del cliente.
- Secreto del cliente.
- Dirección de retorno autorizada.

La dirección autorizada debe coincidir con GOOGLE_REDIRECT_URI.

### 9.2 Facebook OAuth 2.0

Se utiliza una aplicación creada en Meta for Developers.

Se configuran:

- Identificador de la aplicación.
- Secreto de la aplicación.
- Dirección de retorno autorizada.

La dirección autorizada debe coincidir con FACEBOOK_REDIRECT_URI.

### 9.3 EmailJS

Se utiliza el paquete @emailjs/nodejs desde el backend para enviar los códigos de verificación de correo electrónico.

Se configuran:

- Identificador del servicio.
- Identificador de la plantilla.
- Clave pública.
- Clave privada.

Las credenciales permanecen en variables de entorno.

## 10. Despliegue

Los tres microservicios se encuentran desplegados de manera independiente en Render.

| Microservicio | Rama | Plataforma | Dirección pública |
|---|---|---|---|
| Autenticación | srv-autenticacion | Render | https://srv-autenticacion-gu3v.onrender.com |
| Gestión | srv-gestion | Render | https://srv-gestion-lxs8.onrender.com |
| Reportes | srv-reportes | Render | https://srv-reportes-1ftb.onrender.com |

### Configuración de despliegue

Los servicios utilizan:

- Runtime: Node.
- Build Command: npm install.
- Start Command: npm start.
- Región: Oregon.
- Plan: Free.

Directorios raíz:

| Microservicio | Root Directory |
|---|---|
| Autenticación | Raíz del repositorio |
| Gestión | srv-gestion |
| Reportes | srv-reportes |

Las variables de entorno se configuran desde el panel de Render.

El microservicio de reportes utiliza GESTION_URL para comunicarse con el servicio de gestión.

## 11. Comunicación con React Native

La aplicación móvil consume los microservicios mediante solicitudes HTTP y HTTPS.

La autenticación se realiza mediante el encabezado:

    Authorization: Bearer <token>

Las respuestas de las API utilizan JSON, excepto las descargas de documentos PDF y las redirecciones OAuth.

El formato general de errores es:

    {
      "error": "Mensaje del error",
      "detalles": []
    }

La aplicación debe utilizar las direcciones públicas de los microservicios y enviar el JWT en las solicitudes protegidas.

## 12. Seguridad y validaciones

El proyecto contempla las siguientes medidas:

- Contraseñas protegidas mediante hash.
- Verificación del correo electrónico.
- Códigos de verificación de un solo uso.
- Códigos OAuth de un solo uso.
- Validación de JWT mediante middleware.
- Consultas SQL parametrizadas.
- Uso de variables de entorno para credenciales y secretos.
- Encapsulamiento de entidades mediante campos privados.
- Validación de los datos recibidos.
- Manejo de errores.
- Protección de información sensible en las respuestas.

## 13. Estructura de ramas

El repositorio utiliza cuatro ramas principales:

| Rama | Contenido |
|---|---|
| main | Documentación general, scripts SQL, colección Postman y evidencias |
| srv-autenticacion | Código del microservicio de autenticación |
| srv-gestion | Código del microservicio de gestión |
| srv-reportes | Código del microservicio de reportes |

Las ramas de los microservicios se mantienen independientes.

Cada servicio dispone de su propia configuración y dependencias.

## 14. Entregables

El proyecto contempla los siguientes elementos:

- README.md con la documentación general.
- Código fuente del microservicio de autenticación.
- Código fuente del microservicio de gestión.
- Código fuente del microservicio de reportes.
- Scripts SQL de PostgreSQL.
- Archivos .env.example.
- Colección de Postman.
- Evidencias de funcionamiento.
- Reporte PDF de ejemplo.

### Organización de la documentación

    backend-documentacion/
    |
    |-- README.md
    |
    |-- parametrization/
    |   |-- authentication.sql
    |   |-- gestion.sql
    |
    |-- postman/
    |   |-- Backend-Microservicios.postman_collection.json
    |
    |-- docs/
        |-- evidencias/
        |-- reporte_ejemplo.pdf

## 15. Generación del reporte PDF

El microservicio de reportes utiliza PDFKit para generar documentos PDF.

La dependencia se encuentra declarada en el archivo package.json.

El endpoint de generación del reporte es:

    GET /api/reportes/personas

La solicitud requiere un JWT válido.

El documento generado se entrega como archivo PDF descargable.

## Repositorio

GitHub:

https://github.com/rudydayanapalacios-wq/backend-microservicios