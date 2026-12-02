-- Fase 1: historial de cambios y borrado lógico de usuarios/aprendices
-- La inmutabilidad, RLS y permisos se aplican en la migración siguiente.

-- AlterTable
ALTER TABLE "aprendices"
  ADD COLUMN "deleted_at" TIMESTAMP(3),
  ADD COLUMN "deleted_by" UUID;

-- AlterTable
ALTER TABLE "usuarios"
  ADD COLUMN "deleted_at" TIMESTAMP(3),
  ADD COLUMN "deleted_by" UUID;

-- CreateTable
CREATE TABLE "historial_cambios" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "entidad" VARCHAR(50) NOT NULL,
  "entidad_id" UUID NOT NULL,
  "accion" VARCHAR(20) NOT NULL,
  "datos_anteriores" JSONB,
  "datos_nuevos" JSONB,
  "campos_modificados" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "usuario_id" VARCHAR(64),
  "usuario_rol" VARCHAR(30),
  "ip" VARCHAR(45),
  "user_agent" VARCHAR(512),
  "request_id" VARCHAR(64),
  "restaurado_de_id" UUID,
  "motivo" TEXT,
  CONSTRAINT "historial_cambios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "aprendices_deleted_at_idx" ON "aprendices"("deleted_at");

-- CreateIndex
CREATE INDEX "usuarios_deleted_at_idx" ON "usuarios"("deleted_at");

-- CreateIndex
CREATE INDEX "historial_cambios_entidad_entidad_id_idx" ON "historial_cambios"("entidad", "entidad_id");

-- CreateIndex
CREATE INDEX "historial_cambios_entidad_entidad_id_created_at_idx" ON "historial_cambios"("entidad", "entidad_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "historial_cambios_created_at_idx" ON "historial_cambios"("created_at" DESC);

-- CreateIndex
CREATE INDEX "historial_cambios_usuario_id_idx" ON "historial_cambios"("usuario_id");

-- CreateIndex
CREATE INDEX "historial_cambios_accion_idx" ON "historial_cambios"("accion");

-- CreateIndex
CREATE INDEX "historial_cambios_entidad_accion_idx" ON "historial_cambios"("entidad", "accion");

-- AddForeignKey (auto-relación de restauración)
ALTER TABLE "historial_cambios"
  ADD CONSTRAINT "historial_cambios_restaurado_de_id_fkey"
  FOREIGN KEY ("restaurado_de_id") REFERENCES "historial_cambios"("id")
  ON DELETE NO ACTION ON UPDATE NO ACTION;
