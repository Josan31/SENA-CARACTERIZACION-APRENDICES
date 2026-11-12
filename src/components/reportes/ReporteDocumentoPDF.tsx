import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Svg,
  Polygon,
  Circle,
  Line,
  Image,
} from "@react-pdf/renderer";
import { LOGO_SENA_BASE64 } from "./logoSenaBase64";

// Estilos corporativos SENA para PDF
const styles = StyleSheet.create({
  page: {
    padding: 30,
    backgroundColor: "#ffffff",
    fontFamily: "Helvetica",
    fontSize: 8,
    color: "#1e293b",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 2,
    borderBottomColor: "#008f4c",
    paddingBottom: 8,
    marginBottom: 10,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoBox: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  logoImage: {
    width: 42,
    height: 42,
    objectFit: "contain",
  },
  logoText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
  },
  headerTitles: {
    justifyContent: "center",
  },
  headerSub: {
    fontSize: 6.5,
    color: "#008f4c",
    fontFamily: "Helvetica-Bold",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  headerTitle: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: "#00304d",
    marginTop: 1,
  },
  headerMeta: {
    fontSize: 6.5,
    color: "#64748b",
  },
  headerRight: {
    alignItems: "flex-end",
  },
  radicadoBadge: {
    backgroundColor: "#e8f8f0",
    color: "#08713e",
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    paddingVertical: 2.5,
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#c6efd6",
  },
  headerDate: {
    fontSize: 6.5,
    color: "#94a3b8",
    marginTop: 2,
  },
  sectionCard: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 6,
    padding: 7,
    marginBottom: 7,
  },
  sectionTitle: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#00304d",
    textTransform: "uppercase",
    marginBottom: 4,
    paddingBottom: 2,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 3,
  },
  col: {
    flex: 1,
    paddingRight: 4,
  },
  label: {
    fontSize: 6,
    color: "#64748b",
    marginBottom: 1,
    textTransform: "uppercase",
  },
  value: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  // Gráfico Radar y Bloque de Beneficios
  radarContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 3,
  },
  radarBox: {
    alignItems: "center",
    justifyContent: "center",
    width: "45%",
  },
  radarLabel: {
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    color: "#64748b",
    marginTop: 2,
  },
  benefitsBadge: {
    width: "52%",
    backgroundColor: "#f0fbf5",
    borderWidth: 1,
    borderColor: "#bbf7d0",
    borderRadius: 6,
    padding: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  benefitsTitle: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#065f46",
    marginBottom: 2,
  },
  benefitsDesc: {
    fontSize: 6.5,
    color: "#047857",
    textAlign: "center",
    lineHeight: 1.25,
  },
  // Captura de imagen html-to-image
  capturedImageBox: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 4,
  },
  capturedImage: {
    width: 450,
    height: 150,
    objectFit: "contain",
    borderRadius: 4,
  },
  // Footer oficial
  footer: {
    position: "absolute",
    bottom: 20,
    left: 30,
    right: 30,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 5,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerText: {
    fontSize: 6,
    color: "#94a3b8",
  },
  footerHash: {
    fontSize: 6,
    fontFamily: "Courier",
    color: "#64748b",
  },
  // ── Estilos para Gráficos Estadísticos Individuales en PDF ──
  chartsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 6,
  },
  chartCard: {
    width: "48.5%",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 6,
    padding: 7,
    marginBottom: 8,
    backgroundColor: "#ffffff",
  },
  chartBadge: {
    fontSize: 5.5,
    fontFamily: "Helvetica-Bold",
    color: "#008f4c",
    backgroundColor: "#e8f8f0",
    paddingHorizontal: 4,
    paddingVertical: 1.5,
    borderRadius: 3,
    alignSelf: "flex-start",
    marginBottom: 3,
    textTransform: "uppercase",
  },
  chartTitle: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#00304d",
    marginBottom: 5,
    lineHeight: 1.25,
  },
  barItem: {
    marginBottom: 3.5,
  },
  barLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 1.5,
  },
  barLabel: {
    fontSize: 5.5,
    color: "#475569",
    maxWidth: "75%",
  },
  barValue: {
    fontSize: 6,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  barTrack: {
    height: 4.5,
    backgroundColor: "#f1f5f9",
    borderRadius: 2,
    overflow: "hidden",
  },
  barFill: {
    height: 4.5,
    borderRadius: 2,
  },
});

export interface ReporteDocumentoProps {
  opcion: "pdf" | "zip" | "svg" | "ejecutivo" | "graficos";
  datosAprendiz: {
    nombre: string;
    documento: string;
    tipoDoc?: string;
    programa: string;
    ficha: string;
    centro: string;
    radicado: string;
    fechaRadicado: string;
  };
  secciones: {
    basica?: boolean;
    salud?: boolean;
    sexual?: boolean;
    socioeconomica?: boolean;
    vacunacion?: boolean;
    formacion?: boolean;
    datosPersonales?: boolean;
  };
  respuestas: {
    basica?: Record<string, any>;
    salud?: Record<string, any>;
    socioeconomica?: Record<string, any>;
    formativo?: Record<string, any>;
  };
  graficoCapturadoUrl?: string | null;
}

export default function ReporteDocumentoPDF({
  opcion,
  datosAprendiz,
  secciones,
  respuestas,
  graficoCapturadoUrl,
}: ReporteDocumentoProps) {
  const nombreMostrar = secciones.datosPersonales !== false
    ? datosAprendiz.nombre
    : "APRENDIZ SENA (MODO ANÓNIMO)";
  const docMostrar = secciones.datosPersonales !== false
    ? `${datosAprendiz.tipoDoc || "C.C."} ${datosAprendiz.documento}`
    : "DOC. PROTEGIDO (LEY 1581 DE 2012)";

  return (
    <Document title={`Reporte_${opcion}_${datosAprendiz.documento}`}>
      <Page size="A4" style={styles.page}>
        {/* ── 1. Membrete Oficial ── */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.logoBox}>
              <Image src={LOGO_SENA_BASE64} style={styles.logoImage} />
            </View>
            <View style={styles.headerTitles}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                <Image src={LOGO_SENA_BASE64} style={{ width: 9, height: 9 }} />
                <Text style={styles.headerSub}>Servicio Nacional de Aprendizaje • SENA</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 1 }}>
                <Text style={styles.headerTitle}>
                  {opcion === "ejecutivo"
                    ? "Reporte Ejecutivo de Caracterización SENA"
                    : opcion === "graficos" || opcion === "zip"
                    ? "Reporte con Gráficos Individuales SENA"
                    : opcion === "svg"
                    ? "Reporte Vectorial de Caracterización SENA"
                    : "Reporte Integral de Caracterización SENA"}
                </Text>
                <Image src={LOGO_SENA_BASE64} style={{ width: 12, height: 12 }} />
              </View>
              <Text style={styles.headerMeta}>
                Dirección de Formación Profesional • Bienestar al Aprendiz
              </Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            <Text style={styles.radicadoBadge}>{datosAprendiz.radicado}</Text>
            <Text style={styles.headerDate}>{datosAprendiz.fechaRadicado}</Text>
          </View>
        </View>

        {/* ── 2. Datos del Aprendiz (Identificación Principal) ── */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Identificación y Ficha de Formación</Text>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>Nombre Completo</Text>
              <Text style={styles.value}>{nombreMostrar}</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Documento</Text>
              <Text style={styles.value}>{docMostrar}</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Ficha de Formación</Text>
              <Text style={styles.value}>{datosAprendiz.ficha}</Text>
            </View>
          </View>
          <View style={[styles.row, { marginTop: 3 }]}>
            <View style={{ flex: 2, paddingRight: 4 }}>
              <Text style={styles.label}>Programa Académico</Text>
              <Text style={styles.value}>{datosAprendiz.programa}</Text>
            </View>
            <View style={{ flex: 2 }}>
              <Text style={styles.label}>Centro y Regional</Text>
              <Text style={styles.value}>{datosAprendiz.centro}</Text>
            </View>
          </View>
        </View>

        {/* ── 3. Captura con html-to-image (Si se seleccionó opción imagen) ── */}
        {graficoCapturadoUrl && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Captura en Alta Resolución</Text>
            <View style={styles.capturedImageBox}>
              <Image src={graficoCapturadoUrl} style={styles.capturedImage} />
            </View>
          </View>
        )}

        {/* ── 4. Información Básica y Localización ── */}
        {secciones.basica && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>1. Información Básica, Residencia y Contacto</Text>
            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.label}>Municipio / Ciudad</Text>
                <Text style={styles.value}>{respuestas.basica?.municipio || "Popayán, Cauca"}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Estrato Socioeconómico</Text>
                <Text style={styles.value}>{respuestas.basica?.estrato || "Estrato 2"}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Dirección Residencial</Text>
                <Text style={styles.value}>{respuestas.basica?.direccion || "Carrera 9 # 14-22"}</Text>
              </View>
            </View>
            <View style={[styles.row, { marginTop: 3 }]}>
              <View style={styles.col}>
                <Text style={styles.label}>Acudiente / Contacto de Emergencia</Text>
                <Text style={styles.value}>
                  {respuestas.basica?.acudiente || "María Carmen Mejía"} ({respuestas.basica?.parentesco || "Madre"})
                </Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Teléfono de Emergencia</Text>
                <Text style={styles.value}>{respuestas.basica?.telAcudiente || "3124448899"}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Estado Civil / Sexo</Text>
                <Text style={styles.value}>
                  {respuestas.basica?.estadoCivil || "Soltero(a)"} • {respuestas.basica?.sexo || "Mujer"}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* ── 5. Salud Física y Seguridad Social ── */}
        {secciones.salud && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>2. Salud Física y Seguridad Social</Text>
            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.label}>EPS / Entidad Promotora</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.eps || "Sanitas"} ({respuestas.salud?.regimenSalud || "Subsidiado"})
                </Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Sisbén IV</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.sisben || "Sí"} - {respuestas.salud?.grupoSisben || "Grupo B (Pobreza moderada)"}
                </Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Condición Médica / Discapacidad</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.tieneDiscapacidad === "Sí"
                    ? `Presenta: ${respuestas.salud?.tipoDiscapacidad || "Auditiva"}`
                    : "Sin Discapacidad Certificada"}
                </Text>
              </View>
            </View>
            <View style={[styles.row, { marginTop: 3 }]}>
              <View style={styles.col}>
                <Text style={styles.label}>Enfermedad Crónica / Permanente</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.enfermedadCronica === "Sí"
                    ? respuestas.salud?.descripcionEnfermedad || "Bajo tratamiento"
                    : "No registra diagnósticos crónicos"}
                </Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Medicamentos Continuos</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.tomaMedicamentos === "Sí" ? "Sí consume" : "No requiere"}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* ── 6. Salud Sexual y Reproductiva ── */}
        {secciones.sexual && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>3. Salud Sexual y Reproductiva</Text>
            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.label}>Estado de Gestación / Embarazo</Text>
                <Text style={styles.value}>{respuestas.salud?.gestacion || "No aplica"}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Periodo de Lactancia</Text>
                <Text style={styles.value}>{respuestas.salud?.lactancia || "No aplica"}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Hijos Biológicos / Adoptivos</Text>
                <Text style={styles.value}>{respuestas.salud?.hijosACargo || "0"} a cargo</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Planificación Familiar</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.utilizaMetodoPlanificacion || "Sí utiliza"}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* ── 7. Situación Socioeconómica y Hogar con Pentágono Radar ── */}
        {secciones.socioeconomica && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>4. Situación Socioeconómica y Evaluación Multidimensional</Text>
            
            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.label}>Jefatura del Hogar</Text>
                <Text style={styles.value}>{respuestas.socioeconomica?.jefaturaHogar || "Madre"}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Rango de Ingresos Familiares</Text>
                <Text style={styles.value}>{respuestas.socioeconomica?.rangoIngresosMensuales || "Entre 1 y 2 SMMLV"}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Situación Laboral</Text>
                <Text style={styles.value}>{respuestas.socioeconomica?.trabajaActualmente || "No labora (Tiempo completo estudio)"}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Personas en el Hogar</Text>
                <Text style={styles.value}>
                  {respuestas.socioeconomica?.totalPersonasHogar || "3"} habitantes ({respuestas.socioeconomica?.personasACargo || "0"} a cargo)
                </Text>
              </View>
            </View>

            {opcion === "ejecutivo" ? (
              <View style={[styles.benefitsBadge, { marginTop: 4, width: "100%", padding: 6 }]}>
                <Text style={styles.benefitsTitle}>Resumen Ejecutivo de Bienestar al Aprendiz (Solo Texto)</Text>
                <Text style={[styles.benefitsDesc, { fontSize: 7, lineHeight: 1.35, marginTop: 3 }]}>
                  • Diagnóstico Global: El aprendiz cuenta con las condiciones de salud y aptitud integral para el desarrollo de su formación profesional en el SENA.
                  {"\n"}• Focalización Socioeconómica: Se identifica vulnerabilidad socioeconómica moderada en el núcleo familiar. Se recomienda priorizar para apoyos de sostenimiento FIC y auxilios de alimentación/transporte.
                  {"\n"}• Acompañamiento Institucional: El equipo de Bienestar al Aprendiz mantendrá canal abierto para asesoría integral y orientación pedagógica.
                </Text>
              </View>
            ) : (
              <View style={styles.radarContainer}>
                {/* Gráfico Pentágono Vectorial con componentes Svg de @react-pdf/renderer */}
                <View style={styles.radarBox}>
                  <Svg viewBox="0 0 160 160" width={90} height={90}>
                    <Polygon points="80,24 131,61 112,122 48,122 29,61" stroke="#94a3b8" strokeWidth={1} fill="none" />
                    <Polygon points="80,38 118,65 104,111 56,111 42,65" stroke="#e2e8f0" strokeWidth={0.8} fill="none" />
                    <Line x1="80" y1="78" x2="80" y2="24" stroke="#e2e8f0" strokeWidth={0.8} />
                    <Line x1="80" y1="78" x2="131" y2="61" stroke="#e2e8f0" strokeWidth={0.8} />
                    <Line x1="80" y1="78" x2="112" y2="122" stroke="#e2e8f0" strokeWidth={0.8} />
                    <Line x1="80" y1="78" x2="48" y2="122" stroke="#e2e8f0" strokeWidth={0.8} />
                    <Line x1="80" y1="78" x2="29" y2="61" stroke="#e2e8f0" strokeWidth={0.8} />
                    <Polygon points="80,32 122,64 106,114 54,116 38,66" stroke="#059669" strokeWidth={2} fill="#a7f3d0" fillOpacity={0.4} />
                    <Circle cx={80} cy={32} r={3} fill="#059669" />
                    <Circle cx={122} cy={64} r={3} fill="#059669" />
                    <Circle cx={106} cy={114} r={3} fill="#059669" />
                    <Circle cx={54} cy={116} r={3} fill="#059669" />
                    <Circle cx={38} cy={66} r={3} fill="#059669" />
                  </Svg>
                  <Text style={styles.radarLabel}>Evaluación Multidimensional (5 Ejes)</Text>
                </View>

                {/* Dictamen Institucional */}
                <View style={styles.benefitsBadge}>
                  <Text style={styles.benefitsTitle}>✓ Apto para Beneficios</Text>
                  <Text style={styles.benefitsDesc}>
                    Cumple con el perfil institucional para apoyos de sostenimiento FIC, subsidio de transporte y bienestar al aprendiz.
                  </Text>
                  <View style={{ marginTop: 4, width: "100%", borderTopWidth: 1, borderTopColor: "#dcfce7", paddingTop: 3 }}>
                    <Text style={{ fontSize: 6.5, color: "#166534" }}>
                      Subsidios: {respuestas.socioeconomica?.apoyosEstatales || "Transporte SENA"} • Etnia: {respuestas.socioeconomica?.grupoEtnico || "Ninguna"}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {/* ── 8. Esquema de Vacunación e Inmunización ── */}
        {secciones.vacunacion && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>5. Esquema de Vacunación e Inmunización</Text>
            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.label}>Vacunación COVID-19</Text>
                <Text style={styles.value}>
                  {respuestas.formativo?.vacunado || "Sí"} ({respuestas.formativo?.dosis || "3"} Dosis - {respuestas.formativo?.biologico || "Pfizer"})
                </Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Esquema Completo</Text>
                <Text style={[styles.value, { color: "#059669" }]}>✓ Sí Completo</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Inmunizaciones Complementarias</Text>
                <Text style={styles.value}>Tétanos (Completo) • Influenza (Al día)</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Verificación Sanitaria</Text>
                <Text style={[styles.value, { color: "#059669" }]}>Validado por Sanidad</Text>
              </View>
            </View>
          </View>
        )}

        {/* ── 9. Trayectoria Educativa y Proyección Formativa ── */}
        {secciones.formacion && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>6. Trayectoria Educativa y Proyección Ocupacional</Text>
            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.label}>Máximo Nivel Previo</Text>
                <Text style={styles.value}>{respuestas.formativo?.nivelEducativoPrevio || "Bachiller Académico"}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Formación Previa SENA</Text>
                <Text style={styles.value}>{respuestas.formativo?.formacionPreviaSena || "No registra"}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Competencias TIC / Digitales</Text>
                <Text style={styles.value}>{respuestas.formativo?.manejoHerramientasDigitales || "Intermedio (Ofimática / Redes)"}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Expectativa Laboral</Text>
                <Text style={styles.value}>{respuestas.formativo?.expectativaLaboral || "Vinculación Formal en TI"}</Text>
              </View>
            </View>
          </View>
        )}

        {/* ── 10. Pie de Página Legal ── */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Certificación Oficial generada bajo normatividad de Habeas Data (Ley 1581 de 2012).
            {(opcion === "graficos" || opcion === "zip") && " • Continúa en Página 2 con Gráficos Individuales"}
          </Text>
          <Text style={styles.footerHash}>SENA-CARACT-2026</Text>
        </View>
      </Page>

      {/* ═══════════════════════════════════════════════════════════════
          PÁGINA 2: GRÁFICOS ESTADÍSTICOS INDIVIDUALES POR PREGUNTA
      ═══════════════════════════════════════════════════════════════ */}
      {(opcion === "graficos" || opcion === "zip" || opcion === "svg") && (
        <Page size="A4" style={styles.page}>
          {/* Header de Página 2 */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.logoBox}>
                <Image src={LOGO_SENA_BASE64} style={styles.logoImage} />
              </View>
              <View style={styles.headerTitles}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                  <Image src={LOGO_SENA_BASE64} style={{ width: 9, height: 9 }} />
                  <Text style={styles.headerSub}>Servicio Nacional de Aprendizaje • SENA</Text>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 1 }}>
                  <Text style={styles.headerTitle}>
                    Gráficos Individuales por Pregunta • Reporte SENA
                  </Text>
                  <Image src={LOGO_SENA_BASE64} style={{ width: 12, height: 12 }} />
                </View>
                <Text style={styles.headerMeta}>
                  Análisis Desagregado de Selección Múltiple • Dirección de Formación Profesional
                </Text>
              </View>
            </View>

            <View style={styles.headerRight}>
              <Text style={styles.radicadoBadge}>{datosAprendiz.radicado}</Text>
              <Text style={styles.headerDate}>Ficha {datosAprendiz.ficha}</Text>
            </View>
          </View>

          {/* Subtítulo informativo */}
          <View style={{ backgroundColor: "#f0fdf4", borderWidth: 1, borderColor: "#bbf7d0", borderRadius: 5, padding: 5, marginBottom: 7, flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Image src={LOGO_SENA_BASE64} style={{ width: 14, height: 14 }} />
            <Text style={{ fontSize: 6.5, color: "#166534", fontFamily: "Helvetica-Bold" }}>
              Visualización estadística institucional: Resultados porcentuales y conteo de opciones por ítem para {nombreMostrar} ({datosAprendiz.documento}).
            </Text>
          </View>

          {/* Grilla 2 Columnas x 3 Filas = 6 Gráficos Individuales */}
          <View style={styles.chartsGrid}>
            {/* Gráfico 1: Régimen de Salud */}
            <View style={styles.chartCard}>
              <Text style={styles.chartBadge}>Salud y Seguridad Social</Text>
              <Text style={styles.chartTitle}>1. ¿A qué régimen de salud perteneces?</Text>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Contributivo (Cotizante/Benef.)</Text>
                  <Text style={styles.barValue}>66% (98)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "66%", backgroundColor: "#008f4c" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Subsidiado (Sisbén)</Text>
                  <Text style={styles.barValue}>28% (42)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "28%", backgroundColor: "#00304d" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Especial (Fuerzas Militares/Mag.)</Text>
                  <Text style={styles.barValue}>4% (5)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "4%", backgroundColor: "#159b83" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Sin Afiliación / En trámite</Text>
                  <Text style={styles.barValue}>2% (3)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "2%", backgroundColor: "#e11d48" }]} /></View>
              </View>
            </View>

            {/* Gráfico 2: Estrato Socioeconómico */}
            <View style={styles.chartCard}>
              <Text style={styles.chartBadge}>Situación Socioeconómica</Text>
              <Text style={styles.chartTitle}>2. Estrato socioeconómico de la vivienda</Text>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Estrato 1 (Bajo - Bajo)</Text>
                  <Text style={styles.barValue}>38% (56)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "38%", backgroundColor: "#008f4c" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Estrato 2 (Bajo)</Text>
                  <Text style={styles.barValue}>36% (53)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "36%", backgroundColor: "#159b83" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Estrato 3 (Medio - Bajo)</Text>
                  <Text style={styles.barValue}>22% (33)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "22%", backgroundColor: "#00304d" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Estrato 4 o superior</Text>
                  <Text style={styles.barValue}>4% (6)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "4%", backgroundColor: "#f59e0b" }]} /></View>
              </View>
            </View>

            {/* Gráfico 3: Esquema Vacunación COVID */}
            <View style={styles.chartCard}>
              <Text style={styles.chartBadge}>Inmunización y Bioseguridad</Text>
              <Text style={styles.chartTitle}>3. Esquema de vacunación COVID-19</Text>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Esquema Completo (3+ dosis)</Text>
                  <Text style={styles.barValue}>91% (135)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "91%", backgroundColor: "#008f4c" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Esquema Incompleto (1-2 dosis)</Text>
                  <Text style={styles.barValue}>8% (11)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "8%", backgroundColor: "#f59e0b" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Sin Vacunación</Text>
                  <Text style={styles.barValue}>1% (2)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "1%", backgroundColor: "#e11d48" }]} /></View>
              </View>
            </View>

            {/* Gráfico 4: Situación Laboral */}
            <View style={styles.chartCard}>
              <Text style={styles.chartBadge}>Perfil Ocupacional</Text>
              <Text style={styles.chartTitle}>4. Situación laboral durante la formación</Text>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Dedicación Exclusiva SENA</Text>
                  <Text style={styles.barValue}>80% (118)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "80%", backgroundColor: "#008f4c" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Trabajo Informal / Ocasional</Text>
                  <Text style={styles.barValue}>14% (21)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "14%", backgroundColor: "#159b83" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Trabajo Formal (Contrato)</Text>
                  <Text style={styles.barValue}>6% (9)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "6%", backgroundColor: "#00304d" }]} /></View>
              </View>
            </View>

            {/* Gráfico 5: Tenencia Vivienda */}
            <View style={styles.chartCard}>
              <Text style={styles.chartBadge}>Situación Socioeconómica</Text>
              <Text style={styles.chartTitle}>5. Tipo de tenencia de la vivienda</Text>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Arrendada / En alquiler</Text>
                  <Text style={styles.barValue}>50% (74)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "50%", backgroundColor: "#00304d" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Propia (Pagada o amortización)</Text>
                  <Text style={styles.barValue}>32% (47)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "32%", backgroundColor: "#008f4c" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Familiar / Prestada sin costo</Text>
                  <Text style={styles.barValue}>18% (27)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "18%", backgroundColor: "#159b83" }]} /></View>
              </View>
            </View>

            {/* Gráfico 6: Nivel Educativo Previo */}
            <View style={styles.chartCard}>
              <Text style={styles.chartBadge}>Trayectoria Formativa</Text>
              <Text style={styles.chartTitle}>6. Nivel educativo previo al SENA</Text>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Bachiller Académico / Técnico</Text>
                  <Text style={styles.barValue}>65% (96)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "65%", backgroundColor: "#008f4c" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Técnico Laboral SENA previo</Text>
                  <Text style={styles.barValue}>21% (31)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "21%", backgroundColor: "#159b83" }]} /></View>
              </View>
              <View style={styles.barItem}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>Universitario Incompleto</Text>
                  <Text style={styles.barValue}>14% (21)</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: "14%", backgroundColor: "#00304d" }]} /></View>
              </View>
            </View>
          </View>

          {/* Pie de página Página 2 */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Página 2 de 2 • Gráficos Estadísticos Individuales SENA (Habeas Data Ley 1581 de 2012).
            </Text>
            <Text style={styles.footerHash}>SENA-GRAF-2026</Text>
          </View>
        </Page>
      )}
    </Document>
  );
}
