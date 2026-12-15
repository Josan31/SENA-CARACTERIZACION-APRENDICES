CREATE TABLE IF NOT EXISTS "formularios" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "modulo_id" VARCHAR(80) NOT NULL UNIQUE,
  "nombre" VARCHAR(150) NOT NULL,
  "descripcion" TEXT,
  "activo" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "preguntas_formulario" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "formulario_id" UUID NOT NULL REFERENCES "formularios"("id") ON DELETE CASCADE,
  "modulo_id" VARCHAR(80) NOT NULL,
  "seccion" VARCHAR(150) NOT NULL DEFAULT 'General',
  "label" VARCHAR(500) NOT NULL,
  "tipo" VARCHAR(40) NOT NULL,
  "placeholder" VARCHAR(500),
  "requerido" BOOLEAN NOT NULL DEFAULT false,
  "orden" INTEGER NOT NULL DEFAULT 0,
  "activo" BOOLEAN NOT NULL DEFAULT true,
  "opciones" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "preguntas_formulario_formulario_id_idx" ON "preguntas_formulario"("formulario_id");
CREATE INDEX IF NOT EXISTS "preguntas_formulario_modulo_id_idx" ON "preguntas_formulario"("modulo_id");
