@'
-- =====================================================
-- MICROSERVICIO: AUTENTICACIÓN
-- ESQUEMA: authentication
-- BASE DE DATOS: PostgreSQL - Supabase
-- =====================================================

BEGIN;

CREATE SCHEMA IF NOT EXISTS authentication;

-- SECUENCIAS

CREATE SEQUENCE IF NOT EXISTS authentication.estados_oauth_id_seq;
CREATE SEQUENCE IF NOT EXISTS authentication.codigos_oauth_id_seq;

-- USUARIOS

CREATE TABLE IF NOT EXISTS authentication.usuarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    correo VARCHAR(255) NOT NULL UNIQUE,
    correo_verificado BOOLEAN NOT NULL DEFAULT FALSE,
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    nombre VARCHAR(100)
);

-- PROVEEDORES DE AUTENTICACIÓN

CREATE TABLE IF NOT EXISTS authentication.proveedores_autenticacion (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    proveedor VARCHAR(20) NOT NULL,
    identificador_proveedor VARCHAR(255),
    password_hash TEXT,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_proveedores_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES authentication.usuarios(id),

    CONSTRAINT uq_proveedor_identificador
        UNIQUE (proveedor, identificador_proveedor),

    CONSTRAINT uq_usuario_proveedor
        UNIQUE (usuario_id, proveedor),

    CONSTRAINT chk_proveedor
        CHECK (proveedor IN ('email', 'google', 'facebook'))
);

-- VERIFICACIONES DE CORREO

CREATE TABLE IF NOT EXISTS authentication.verificaciones_correo (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id BIGINT NOT NULL UNIQUE,
    token_hash TEXT NOT NULL,
    expira_en TIMESTAMPTZ NOT NULL,
    intentos INTEGER NOT NULL DEFAULT 0,
    usado BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ultimo_reenvio TIMESTAMPTZ,

    CONSTRAINT fk_verificaciones_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES authentication.usuarios(id),

    CONSTRAINT chk_intentos
        CHECK (intentos >= 0 AND intentos <= 5)
);

-- ESTADOS OAUTH

CREATE TABLE IF NOT EXISTS authentication.estados_oauth (
    id BIGINT NOT NULL
        DEFAULT nextval('authentication.estados_oauth_id_seq'::regclass)
        PRIMARY KEY,
    proveedor VARCHAR(20) NOT NULL,
    estado_hash VARCHAR(64) NOT NULL UNIQUE,
    expira_en TIMESTAMPTZ NOT NULL,
    usado BOOLEAN DEFAULT FALSE,
    fecha_creacion TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT proveedor_valido
        CHECK (proveedor IN ('google', 'facebook'))
);

ALTER SEQUENCE authentication.estados_oauth_id_seq
OWNED BY authentication.estados_oauth.id;

-- CÓDIGOS OAUTH

CREATE TABLE IF NOT EXISTS authentication.codigos_oauth (
    id BIGINT NOT NULL
        DEFAULT nextval('authentication.codigos_oauth_id_seq'::regclass)
        PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    codigo_hash VARCHAR(64) NOT NULL UNIQUE,
    expira_en TIMESTAMPTZ NOT NULL,
    usado BOOLEAN DEFAULT FALSE,
    fecha_creacion TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT fk_codigos_oauth_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES authentication.usuarios(id)
);

ALTER SEQUENCE authentication.codigos_oauth_id_seq
OWNED BY authentication.codigos_oauth.id;

COMMIT;
'@ | Set-Content -Path sql\authentication.sql -Encoding UTF8