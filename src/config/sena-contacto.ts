/**
 * Datos oficiales de contacto del SENA para el pie de página.
 * Este es el ÚNICO archivo a editar; el componente Footer no contiene datos.
 */

export const SENA_CONTACTO = {
  /** Nombre institucional */
  nombre: "Servicio Nacional de Aprendizaje – SENA",

  /** Línea gratuita nacional */
  lineaGratuitaNacional: {
    etiqueta: "Línea gratuita nacional",
    numero: "018000 910270",
    telefonoHref: "tel:018000910270",
  },

  /** Bogotá */
  bogota: {
    etiqueta: "Bogotá",
    // verificar en sena.edu.co
    numero: "(601) 736 60 60",
    telefonoHref: "tel:+576017366060", // verificar en sena.edu.co
  },

  /** Correo de atención al ciudadano */
  correo: {
    etiqueta: "Correo",
    direccion: "servicioalciudadano@sena.edu.co",
    mailtoHref: "mailto:servicioalciudadano@sena.edu.co",
  },

  /** Sitio web oficial */
  sitioWeb: {
    etiqueta: "Sitio web",
    url: "https://www.sena.edu.co",
    texto: "www.sena.edu.co",
  },

  /** Dirección General */
  direccionGeneral: {
    etiqueta: "Dirección General",
    direccion: "Calle 57 No. 8-69, Bogotá D.C.",
  },

  /**
   * Enlace a la política de tratamiento de datos personales.
   * Configurable. Déjalo vacío ("") y el enlace NO se muestra.
   * No inventar la URL: completar con la dirección oficial publicada.
   */
  politicaDatosPersonales: {
    etiqueta: "Política de tratamiento de datos personales",
    url: "",
  },

  /** Firma del copyright; el año se calcula automáticamente. */
  copyrightNombre: "SENA",
} as const;
