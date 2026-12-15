import { SENA_CONTACTO } from "@/config/sena-contacto";

/**
 * Pie de página único, idéntico en todas las vistas.
 * Se queda al final del contenido; si la página es corta, abajo de la
 * pantalla; nunca fijo ni flotando. Responsive.
 * Todo el contenido sale de src/config/sena-contacto.ts.
 */
export function Footer() {
  const anioActual = new Date().getFullYear();
  const { politicaDatosPersonales } = SENA_CONTACTO;

  return (
    <footer className="mt-auto w-full shrink-0 border-t border-[#cfe7db] bg-[#eef7f1] text-xs text-slate-600">
      <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Identidad institucional */}
          <div className="min-w-0">
            <p className="text-xs font-extrabold leading-snug text-sena-navy">
              {SENA_CONTACTO.nombre}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
              {SENA_CONTACTO.direccionGeneral.etiqueta}:{" "}
              {SENA_CONTACTO.direccionGeneral.direccion}
            </p>
          </div>

          {/* Contacto */}
          <div className="min-w-0">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wide text-[#087d4b]">
              Contacto
            </h2>
            <ul className="mt-1.5 space-y-1">
              <li className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-slate-500">{SENA_CONTACTO.lineaGratuitaNacional.etiqueta}:</span>
                <a
                  href={SENA_CONTACTO.lineaGratuitaNacional.telefonoHref}
                  className="font-semibold text-[#087d4b] underline-offset-2 hover:underline"
                >
                  {SENA_CONTACTO.lineaGratuitaNacional.numero}
                </a>
              </li>
              <li className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-slate-500">{SENA_CONTACTO.bogota.etiqueta}:</span>
                <a
                  href={SENA_CONTACTO.bogota.telefonoHref}
                  className="font-semibold text-[#087d4b] underline-offset-2 hover:underline"
                >
                  {SENA_CONTACTO.bogota.numero}
                </a>
              </li>
              <li className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-slate-500">{SENA_CONTACTO.correo.etiqueta}:</span>
                <a
                  href={SENA_CONTACTO.correo.mailtoHref}
                  className="font-semibold text-[#087d4b] underline-offset-2 hover:underline break-all"
                >
                  {SENA_CONTACTO.correo.direccion}
                </a>
              </li>
              <li className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-slate-500">{SENA_CONTACTO.sitioWeb.etiqueta}:</span>
                <a
                  href={SENA_CONTACTO.sitioWeb.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#087d4b] underline-offset-2 hover:underline break-all"
                >
                  {SENA_CONTACTO.sitioWeb.texto}
                </a>
              </li>
              {politicaDatosPersonales.url.trim() !== "" && (
                <li>
                  <a
                    href={politicaDatosPersonales.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#087d4b] underline-offset-2 hover:underline"
                  >
                    {politicaDatosPersonales.etiqueta}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-3 border-t border-[#d9e9e0] pt-3">
          <p className="text-[11px] font-medium text-slate-500">
            © {anioActual} {SENA_CONTACTO.copyrightNombre}
          </p>
        </div>
      </div>
    </footer>
  );
}
