// Image de Next.js para imágenes optimizadas con carga lazy y redimensionado automático
import Image from "next/image";

export function AdminBanner() {
  return (
    // Sección principal del banner con degradado verde institucional y esquinas redondeadas
    <section
      aria-labelledby="welcome-heading"
      className="relative flex flex-col lg:flex-row items-center justify-between gap-4 sm:gap-6 rounded-3xl p-5 sm:p-6 md:p-8 shadow-xs border border-gray-100/80 mb-6 md:mb-8 overflow-hidden"
      style={{ background: "linear-gradient(135deg, #c9ede5 0%, #d9f5ef 50%, #ecfaf4 100%)" }}
    >
      {/* Bloque izquierdo: ícono de megáfono + título y descripción institucional */}
      <div className="flex flex-col sm:flex-row items-start gap-3.5 sm:gap-5 flex-1 min-w-0 z-10 lg:pr-72">

        {/* Contenedor del megáfono adaptable en móvil */}
        <div className="relative shrink-0 w-14 h-14 sm:w-[88px] sm:self-stretch">
          <div className="sm:absolute sm:-top-2 sm:-left-1 w-14 h-14 sm:w-24 sm:h-24 drop-shadow-lg pointer-events-none">
            <Image
              src="/admin-images/left-megaphone.png"
              alt="Megáfono"
              fill
              sizes="(max-width: 640px) 56px, 96px"
              className="object-contain"
            />
          </div>
        </div>

        {/* Título y descripción del panel */}
        <div className="flex-1 min-w-0">
          <h2 id="welcome-heading" className="text-base md:text-lg font-extrabold text-sena-navy tracking-tight leading-snug">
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

      {/* Ilustración decorativa anclada al fondo derecho, solo visible en pantallas grandes */}
      <div className="hidden lg:block absolute -right-6 bottom-0 w-[380px] h-[210px] pointer-events-none z-1">
        <Image
          src="/admin-images/card-bienvenida-ilustracion.png"
          alt="Ilustración de gestión institucional"
          fill
          sizes="380px"
          className="object-contain object-bottom drop-shadow-lg"
          priority
        />
      </div>

      {/* Textura de ruido sutil sobre el degradado para darle profundidad visual */}
      <div className="absolute inset-0 pointer-events-none z-0 opacity-40 mix-blend-multiply rounded-3xl overflow-hidden" aria-hidden="true">
        <Image
          src="/login-images/bg-noise-login.png"
          alt="Textura decorativa de fondo"
          fill
          sizes="100vw"
          className="object-cover"
        />
      </div>

      {/* Orbe blanco difuminado en la esquina superior izquierda como acento decorativo */}
      <div className="absolute -top-10 -left-10 h-32 w-32 rounded-full bg-white/40 blur-xl pointer-events-none z-0" aria-hidden="true" />
    </section>
  );
}
