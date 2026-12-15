import Image from "next/image";

export function AdminBanner() {
  return (
    <section
      aria-labelledby="welcome-heading"
      className="relative flex items-center gap-4 rounded-3xl p-5 sm:p-6 md:p-8 shadow-xs border border-gray-100/80 mb-6 md:mb-8 overflow-hidden"
      style={{ background: "linear-gradient(135deg, #c9ede5 0%, #d9f5ef 50%, #ecfaf4 100%)" }}
    >
      {/* Contenido principal — megáfono al lado del texto en la misma fila */}
      <div className="relative z-10 flex items-center gap-4 flex-1 min-w-0 lg:pr-72">
        {/* Megáfono: mismo tamaño en móvil y desktop, alineado con el texto */}
        <div className="shrink-0 w-12 h-12 sm:w-16 sm:h-16 drop-shadow-lg pointer-events-none">
          <Image
            src="/admin-images/left-megaphone.png"
            alt="Megáfono"
            width={64}
            height={64}
            className="object-contain w-full h-full"
          />
        </div>

        {/* Título y descripción */}
        <div className="flex-1 min-w-0">
          <h2 id="welcome-heading" className="text-sm sm:text-base md:text-lg font-extrabold text-sena-navy tracking-tight leading-snug">
            PANEL DE GESTIÓN DE BIENESTAR AL APRENDIZ
          </h2>
          <p className="mt-1.5 text-xs md:text-sm font-medium text-sena-navy/75 leading-relaxed max-w-xl">
            Espacio de supervisión y gestión institucional. Monitorea el estado
            de diligenciamiento de los aprendices, supervisa las respuestas a
            los módulos de caracterización y configura la oferta de apoyos de
            sostenimiento en el SENA.
          </p>
        </div>
      </div>

      {/* Ilustración decorativa — solo desktop */}
      <div className="hidden lg:block absolute -right-6 bottom-0 w-[380px] h-[210px] pointer-events-none z-0">
        <Image
          src="/admin-images/card-bienvenida-ilustracion.png"
          alt=""
          fill
          sizes="380px"
          className="object-contain object-bottom drop-shadow-lg"
          priority
          aria-hidden="true"
        />
      </div>

      {/* Textura de ruido sutil */}
      <div className="absolute inset-0 pointer-events-none z-0 opacity-40 mix-blend-multiply rounded-3xl overflow-hidden" aria-hidden="true">
        <Image
          src="/login-images/bg-noise-login.png"
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
      </div>

      {/* Orbe decorativo */}
      <div className="absolute -top-10 -left-10 h-32 w-32 rounded-full bg-white/40 blur-xl pointer-events-none z-0" aria-hidden="true" />
    </section>
  );
}
