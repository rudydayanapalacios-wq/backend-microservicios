-- =====================================================
-- MICROSERVICIO: GESTIÓN DE PERSONAL
-- ESQUEMA: personal_management
-- BASE DE DATOS: PostgreSQL - Supabase
-- =====================================================

BEGIN;

CREATE SCHEMA IF NOT EXISTS personal_management;

-- =====================================================
-- TABLA: USUARIOS
-- =====================================================

CREATE TABLE IF NOT EXISTS personal_management.usuarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    fecha_nacimiento DATE NOT NULL,
    ciudad VARCHAR(100),
    estado INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT chk_usuarios_estado
        CHECK (estado IN (0, 1))
);

-- =====================================================
-- TABLA: TELEFONOS
-- =====================================================

CREATE TABLE IF NOT EXISTS personal_management.telefonos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    numero VARCHAR(20) NOT NULL,
    tipo VARCHAR(20) NOT NULL,
    estado INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT fk_telefonos_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES personal_management.usuarios(id),

    CONSTRAINT chk_telefonos_tipo
        CHECK (tipo IN ('Celular', 'Fijo', 'Trabajo', 'Otro')),

    CONSTRAINT chk_telefonos_estado
        CHECK (estado IN (0, 1))
);

-- =====================================================
-- TABLA: REDES SOCIALES
-- =====================================================

CREATE TABLE IF NOT EXISTS personal_management.redes_sociales (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,
    estado INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT uq_redes_sociales_nombre
        UNIQUE (nombre),

    CONSTRAINT chk_redes_sociales_estado
        CHECK (estado IN (0, 1))
);

-- =====================================================
-- TABLA: PERFILES SOCIALES
-- =====================================================

CREATE TABLE IF NOT EXISTS personal_management.perfiles_sociales (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    red_social_id BIGINT NOT NULL,
    url VARCHAR(255) NOT NULL,
    estado INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT fk_perfiles_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES personal_management.usuarios(id),

    CONSTRAINT fk_perfiles_red_social
        FOREIGN KEY (red_social_id)
        REFERENCES personal_management.redes_sociales(id),

    CONSTRAINT uq_perfil_usuario_red
        UNIQUE (usuario_id, red_social_id),

    CONSTRAINT chk_perfiles_estado
        CHECK (estado IN (0, 1))
);

-- =====================================================
-- INDICES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_telefonos_usuario
ON personal_management.telefonos(usuario_id);

CREATE INDEX IF NOT EXISTS idx_perfiles_usuario
ON personal_management.perfiles_sociales(usuario_id);

CREATE INDEX IF NOT EXISTS idx_perfiles_red_social
ON personal_management.perfiles_sociales(red_social_id);

COMMIT;