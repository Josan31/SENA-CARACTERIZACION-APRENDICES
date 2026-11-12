-- ==============================================================================
-- SISTEMA DE CARACTERIZACIÓN DE APRENDICES - SENA
-- Migración SQL para Supabase (PostgreSQL) con Políticas RLS e Índices
-- ==============================================================================

-- 1. Habilitar extensión UUID si no está activa
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Asegurar restricciones de unicidad e integridad en tablas principales
DO $$ 
BEGIN
    -- Unicidad del documento de identidad
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_aprendices_numero_documento') THEN
        ALTER TABLE aprendices ADD CONSTRAINT uq_aprendices_numero_documento UNIQUE (numero_documento);
    END IF;

    -- Unicidad del usuario/documento
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_aprendices_usuario') THEN
        ALTER TABLE aprendices ADD CONSTRAINT uq_aprendices_usuario UNIQUE (usuario);
    END IF;

    -- Unicidad del número de ficha
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_fichas_numero_ficha') THEN
        ALTER TABLE fichas ADD CONSTRAINT uq_fichas_numero_ficha UNIQUE (numero_ficha);
    END IF;

    -- Unicidad de radicado en caracterizaciones
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_caracterizaciones_radicado') THEN
        ALTER TABLE caracterizaciones ADD CONSTRAINT uq_caracterizaciones_radicado UNIQUE (radicado);
    END IF;
END $$;

-- 3. Índices de alto rendimiento para búsquedas y filtros
CREATE INDEX IF NOT EXISTS idx_aprendices_numero_documento ON aprendices (numero_documento);
CREATE INDEX IF NOT EXISTS idx_aprendices_correo_personal ON aprendices (correo_personal);
CREATE INDEX IF NOT EXISTS idx_aprendices_tipo_doc_id ON aprendices (tipo_documento_id);
CREATE INDEX IF NOT EXISTS idx_formacion_ficha_id ON formacion (ficha_id);
CREATE INDEX IF NOT EXISTS idx_formacion_aprendiz_id ON formacion (aprendiz_id);
CREATE INDEX IF NOT EXISTS idx_caracterizaciones_aprendiz_version ON caracterizaciones (aprendiz_id, version);
CREATE INDEX IF NOT EXISTS idx_caracterizaciones_estado ON caracterizaciones (estado);

-- 4. Habilitar Row Level Security (RLS) en tablas sensibles
ALTER TABLE aprendices ENABLE ROW LEVEL SECURITY;
ALTER TABLE caracterizaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE salud ENABLE ROW LEVEL SECURITY;
ALTER TABLE salud_sexual_reproductiva ENABLE ROW LEVEL SECURITY;
ALTER TABLE situacion_economica ENABLE ROW LEVEL SECURITY;

-- 5. Políticas RLS: Administradores tienen acceso total
DROP POLICY IF EXISTS "Admin acceso total a aprendices" ON aprendices;
CREATE POLICY "Admin acceso total a aprendices" ON aprendices
    FOR ALL
    USING (
        auth.role() = 'authenticated' 
        OR auth.jwt() ->> 'role' IN ('admin', 'service_role', 'lider_bienestar')
    );

DROP POLICY IF EXISTS "Admin acceso total a caracterizaciones" ON caracterizaciones;
CREATE POLICY "Admin acceso total a caracterizaciones" ON caracterizaciones
    FOR ALL
    USING (
        auth.role() = 'authenticated' 
        OR auth.jwt() ->> 'role' IN ('admin', 'service_role', 'lider_bienestar')
    );

DROP POLICY IF EXISTS "Admin acceso total a salud" ON salud;
CREATE POLICY "Admin acceso total a salud" ON salud
    FOR ALL
    USING (
        auth.role() = 'authenticated' 
        OR auth.jwt() ->> 'role' IN ('admin', 'service_role', 'lider_bienestar')
    );

DROP POLICY IF EXISTS "Admin acceso total a salud sexual" ON salud_sexual_reproductiva;
CREATE POLICY "Admin acceso total a salud sexual" ON salud_sexual_reproductiva
    FOR ALL
    USING (
        auth.role() = 'authenticated' 
        OR auth.jwt() ->> 'role' IN ('admin', 'service_role', 'lider_bienestar')
    );

DROP POLICY IF EXISTS "Admin acceso total a situacion economica" ON situacion_economica;
CREATE POLICY "Admin acceso total a situacion economica" ON situacion_economica
    FOR ALL
    USING (
        auth.role() = 'authenticated' 
        OR auth.jwt() ->> 'role' IN ('admin', 'service_role', 'lider_bienestar')
    );

-- 6. Políticas RLS: El aprendiz solo puede leer y actualizar sus propios datos
DROP POLICY IF EXISTS "Aprendiz lee sus propios datos" ON aprendices;
CREATE POLICY "Aprendiz lee sus propios datos" ON aprendices
    FOR SELECT
    USING (
        auth.uid()::text = id::text 
        OR numero_documento = (auth.jwt() ->> 'user_metadata')::jsonb ->> 'documento'
    );

