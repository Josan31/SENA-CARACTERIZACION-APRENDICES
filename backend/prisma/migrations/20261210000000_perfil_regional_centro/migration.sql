-- Perfil propio: regional/centro, fecha de nacimiento y documento (usuarios);
-- regional/centro (aprendices). Todos los campos son OPCIONALES (nullable):
-- los registros existentes no se ven afectados y "No registrado" se muestra
-- cuando no hay dato. No se inventa ningún valor.

ALTER TABLE "usuarios"
  ADD COLUMN IF NOT EXISTS "tipo_documento" VARCHAR(30),
  ADD COLUMN IF NOT EXISTS "numero_documento" VARCHAR(30),
  ADD COLUMN IF NOT EXISTS "fecha_nacimiento" DATE,
  ADD COLUMN IF NOT EXISTS "regional" VARCHAR(150),
  ADD COLUMN IF NOT EXISTS "centro" VARCHAR(150);

ALTER TABLE "aprendices"
  ADD COLUMN IF NOT EXISTS "regional" VARCHAR(150),
  ADD COLUMN IF NOT EXISTS "centro" VARCHAR(150);

-- El formulario permite teléfonos con hasta 30 caracteres; ampliar la columna
-- (los datos existentes no se afectan; ningún valor se reescribe).
ALTER TABLE "aprendices" ALTER COLUMN "telefono" TYPE VARCHAR(30);
