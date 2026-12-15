-- Catálogos Regional / Centro de formación + vínculos opcionales.
-- Aditiva: no borra columnas, no renombra, no reescribe datos existentes,
-- no rellena valores inventados. regionalId/centroId quedan NULL si no hay
-- coincidencia exacta aprobada con la lista oficial.
-- Los strings legacy `regional`,`centro` de Fase 1 se conservan.

-- AlterTable
ALTER TABLE "aprendices" ADD COLUMN     "centro_id" UUID,
ADD COLUMN     "regional_id" UUID;

-- AlterTable
ALTER TABLE "usuarios" ADD COLUMN     "centro_id" UUID,
ADD COLUMN     "regional_id" UUID;

-- CreateTable
CREATE TABLE "regionales" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nombre" VARCHAR(150) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "regionales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "centros_formacion" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nombre" VARCHAR(150) NOT NULL,
    "regional_id" UUID NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "centros_formacion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "regionales_activo_idx" ON "regionales"("activo");

-- CreateIndex
CREATE UNIQUE INDEX "regionales_nombre_key" ON "regionales"("nombre");

-- CreateIndex
CREATE INDEX "centros_formacion_regional_id_idx" ON "centros_formacion"("regional_id");

-- CreateIndex
CREATE INDEX "centros_formacion_activo_idx" ON "centros_formacion"("activo");

-- CreateIndex
CREATE UNIQUE INDEX "centros_formacion_regional_id_nombre_key" ON "centros_formacion"("regional_id", "nombre");

-- CreateIndex
CREATE INDEX "aprendices_regional_id_idx" ON "aprendices"("regional_id");

-- CreateIndex
CREATE INDEX "aprendices_centro_id_idx" ON "aprendices"("centro_id");

-- CreateIndex
CREATE INDEX "usuarios_regional_id_idx" ON "usuarios"("regional_id");

-- CreateIndex
CREATE INDEX "usuarios_centro_id_idx" ON "usuarios"("centro_id");

-- AddForeignKey
ALTER TABLE "aprendices" ADD CONSTRAINT "aprendices_regional_id_fkey" FOREIGN KEY ("regional_id") REFERENCES "regionales"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aprendices" ADD CONSTRAINT "aprendices_centro_id_fkey" FOREIGN KEY ("centro_id") REFERENCES "centros_formacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_regional_id_fkey" FOREIGN KEY ("regional_id") REFERENCES "regionales"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_centro_id_fkey" FOREIGN KEY ("centro_id") REFERENCES "centros_formacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "centros_formacion" ADD CONSTRAINT "centros_formacion_regional_id_fkey" FOREIGN KEY ("regional_id") REFERENCES "regionales"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
