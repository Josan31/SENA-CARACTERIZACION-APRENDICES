-- Fase 1: integridad, inmutabilidad, RLS y permisos del historial de cambios.

-- Acciones permitidas. EXPORTAR registra la generación de reportes del historial.
ALTER TABLE "historial_cambios"
  ADD CONSTRAINT "chk_historial_cambios_accion"
  CHECK ("accion" IN ('CREAR', 'ACTUALIZAR', 'ELIMINAR', 'RESTAURAR', 'EXPORTAR'));

ALTER TABLE "historial_cambios"
  ADD CONSTRAINT "chk_historial_cambios_entidad_no_vacia"
  CHECK (char_length(btrim("entidad")) > 0);

-- RLS: sin políticas para anon/authenticated. El backend (owner) conserva acceso.
ALTER TABLE "historial_cambios" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "historial_cambios" FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON TABLE public.historial_cambios FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON TABLE public.historial_cambios FROM authenticated';
  END IF;
END
$$;

-- Append-only: bloquea UPDATE, DELETE y TRUNCATE incluso para el owner.
CREATE OR REPLACE FUNCTION "fn_historial_cambios_solo_append"()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  RAISE EXCEPTION 'historial_cambios es append-only: operación % bloqueada', TG_OP;
END;
$function$;

DROP TRIGGER IF EXISTS "trg_historial_cambios_no_update_delete" ON "historial_cambios";
CREATE TRIGGER "trg_historial_cambios_no_update_delete"
  BEFORE UPDATE OR DELETE ON "historial_cambios"
  FOR EACH ROW
  EXECUTE FUNCTION "fn_historial_cambios_solo_append"();

DROP TRIGGER IF EXISTS "trg_historial_cambios_no_truncate" ON "historial_cambios";
CREATE TRIGGER "trg_historial_cambios_no_truncate"
  BEFORE TRUNCATE ON "historial_cambios"
  FOR EACH STATEMENT
  EXECUTE FUNCTION "fn_historial_cambios_solo_append"();

-- Permisos iniciales: admin escribe/restaura; los demás roles solo leen.
INSERT INTO "roles_permisos" ("rol", "modulo", "nivel_acceso")
VALUES
  ('admin', 'historial', 'escritura'),
  ('direccion_regional', 'historial', 'lectura'),
  ('calidad', 'historial', 'lectura')
ON CONFLICT ("rol", "modulo")
DO UPDATE SET "nivel_acceso" = EXCLUDED."nivel_acceso";
