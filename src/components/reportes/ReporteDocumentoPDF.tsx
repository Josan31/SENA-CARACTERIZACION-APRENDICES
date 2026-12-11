import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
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
  const NO_REGISTRADO = "No registrado";
  const nombreMostrar = secciones.datosPersonales !== false
    ? datosAprendiz.nombre || NO_REGISTRADO
    : "APRENDIZ SENA (MODO ANÓNIMO)";
  const docMostrar = secciones.datosPersonales !== false
    ? [datosAprendiz.tipoDoc, datosAprendiz.documento].filter(Boolean).join(" ") || NO_REGISTRADO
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
                <Text style={styles.value}>{respuestas.basica?.municipio || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Estrato Socioeconómico</Text>
                <Text style={styles.value}>{respuestas.basica?.estrato || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Dirección Residencial</Text>
                <Text style={styles.value}>{respuestas.basica?.direccion || NO_REGISTRADO}</Text>
              </View>
            </View>
            <View style={[styles.row, { marginTop: 3 }]}>
              <View style={styles.col}>
                <Text style={styles.label}>Acudiente / Contacto de Emergencia</Text>
                <Text style={styles.value}>
                  {respuestas.basica?.acudiente || NO_REGISTRADO} ({respuestas.basica?.parentesco || NO_REGISTRADO})
                </Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Teléfono de Emergencia</Text>
                <Text style={styles.value}>{respuestas.basica?.telAcudiente || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Estado Civil / Sexo</Text>
                <Text style={styles.value}>
                  {respuestas.basica?.estadoCivil || NO_REGISTRADO} • {respuestas.basica?.sexo || NO_REGISTRADO}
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
                  {respuestas.salud?.eps || NO_REGISTRADO} ({respuestas.salud?.regimenSalud || NO_REGISTRADO})
                </Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Sisbén IV</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.sisben || NO_REGISTRADO} - {respuestas.salud?.grupoSisben || NO_REGISTRADO}
                </Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Condición Médica / Discapacidad</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.tieneDiscapacidad === "Sí"
                    ? `Presenta: ${respuestas.salud?.tipoDiscapacidad || NO_REGISTRADO}`
                    : respuestas.salud?.tieneDiscapacidad || NO_REGISTRADO}
                </Text>
              </View>
            </View>
            <View style={[styles.row, { marginTop: 3 }]}>
              <View style={styles.col}>
                <Text style={styles.label}>Enfermedad Crónica / Permanente</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.enfermedadCronica === "Sí"
                    ? respuestas.salud?.descripcionEnfermedad || NO_REGISTRADO
                    : respuestas.salud?.enfermedadCronica || NO_REGISTRADO}
                </Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Medicamentos Continuos</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.tomaMedicamentos || NO_REGISTRADO}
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
                <Text style={styles.value}>{respuestas.salud?.gestacion || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Periodo de Lactancia</Text>
                <Text style={styles.value}>{respuestas.salud?.lactancia || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Hijos Biológicos / Adoptivos</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.hijosACargo === undefined || respuestas.salud?.hijosACargo === "" || respuestas.salud?.hijosACargo === null
                    ? NO_REGISTRADO
                    : `${respuestas.salud?.hijosACargo} a cargo`}
                </Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Planificación Familiar</Text>
                <Text style={styles.value}>
                  {respuestas.salud?.utilizaMetodoPlanificacion || NO_REGISTRADO}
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
                <Text style={styles.value}>{respuestas.socioeconomica?.jefaturaHogar || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Rango de Ingresos Familiares</Text>
                <Text style={styles.value}>{respuestas.socioeconomica?.rangoIngresosMensuales || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Situación Laboral</Text>
                <Text style={styles.value}>{respuestas.socioeconomica?.trabajaActualmente || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Personas en el Hogar</Text>
                <Text style={styles.value}>
                  {respuestas.socioeconomica?.totalPersonasHogar || NO_REGISTRADO} habitantes (
                    {respuestas.socioeconomica?.personasACargo === undefined || respuestas.socioeconomica?.personasACargo === "" || respuestas.socioeconomica?.personasACargo === null
                      ? NO_REGISTRADO
                      : `${respuestas.socioeconomica?.personasACargo} a cargo`}
                  )
                </Text>
              </View>
            </View>

            <View style={[styles.benefitsBadge, { marginTop: 4, width: "100%", padding: 6 }]}>
              <Text style={styles.benefitsTitle}>Datos registrados</Text>
              <Text style={[styles.benefitsDesc, { fontSize: 7, lineHeight: 1.35, marginTop: 3 }]}>
                Apoyos: {respuestas.socioeconomica?.apoyosEstatales || NO_REGISTRADO}
                {"\n"}Grupo étnico: {respuestas.socioeconomica?.grupoEtnico || NO_REGISTRADO}
              </Text>
            </View>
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
                  {respuestas.formativo?.vacunado || NO_REGISTRADO}
                  {respuestas.formativo?.dosis !== undefined && respuestas.formativo?.dosis !== "" ? ` - ${respuestas.formativo?.dosis} dosis` : ""}
                  {respuestas.formativo?.biologico ? ` - ${respuestas.formativo?.biologico}` : ""}
                </Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Esquema Completo</Text>
                <Text style={styles.value}>{respuestas.formativo?.esquemaCompleto || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Inmunizaciones Complementarias</Text>
                <Text style={styles.value}>{NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Verificación Sanitaria</Text>
                <Text style={styles.value}>{NO_REGISTRADO}</Text>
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
                <Text style={styles.value}>{respuestas.formativo?.nivelEducativoPrevio || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Formación Previa SENA</Text>
                <Text style={styles.value}>{respuestas.formativo?.formacionPreviaSena || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Competencias TIC / Digitales</Text>
                <Text style={styles.value}>{respuestas.formativo?.manejoHerramientasDigitales || NO_REGISTRADO}</Text>
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Expectativa Laboral</Text>
                <Text style={styles.value}>{respuestas.formativo?.expectativaLaboral || NO_REGISTRADO}</Text>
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

      {(opcion === "graficos" || opcion === "zip" || opcion === "svg") && (
        <Page size="A4" style={styles.page}>
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Gráficos individuales por pregunta</Text>
            <Text style={styles.value}>Sin datos</Text>
          </View>
          <View style={styles.footer}>
            <Text style={styles.footerText}>No hay resultados reales agregados para graficar.</Text>
          </View>
        </Page>
      )}
    </Document>
  );
}
