-- Borrado lógico de fichas: desactivar sin eliminar.
ALTER TABLE "fichas" ADD COLUMN "activo" BOOLEAN NOT NULL DEFAULT true;
