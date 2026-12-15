-- Marca obligatoria de cambio de contraseña, usada al restaurar usuarios.
ALTER TABLE "usuarios"
ADD COLUMN "debe_restablecer_password" BOOLEAN NOT NULL DEFAULT false;

-- Los usuarios existentes no quedan obligados a cambiar su clave.
