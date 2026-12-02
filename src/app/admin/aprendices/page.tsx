"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  Users,
  Upload,
  UserPlus,
  Zap,
  Download,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileSpreadsheet,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Database,
  GraduationCap,
  Sparkles,
  BookOpen,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  Eye,
  Check,
  FileUp,
  Key,
} from "lucide-react";
import * as XLSX from "xlsx";
import { apiClient } from "@/lib/api-client";
import { safeErrorMessage } from "@/lib/error-messages";

interface FichaInfo {
  id: string;
  numeroFicha: string;
  programa: string;
  jornada: string;
  modalidad: string;
  nivelFormacion: string;
  instructorResponsable: string;
  totalAprendices: number;
}

interface AprendizItem {
  id: string;
  documento: string;
  tipoDocumento: string;
  tipoDocumentoCompleto: string;
  nombreCompleto: string;
  correo: string;
  correoInstitucional?: string;
  telefono: string;
  sexo: string;
  ficha: string;
  programa: string;
  jornada: string;
  instructor: string;
  estadoCaracterizacion: string;
  radicado: string | null;
  fechaCreacion: string;
}

interface StatsInfo {
  totalAprendices: number;
  totalCompletas: number;
  totalEnCurso: number;
  totalFichas: number;
}

interface ExcelRowPreview {
  index: number;
  documento: string;
  tipoDoc: string;
  nombre: string;
  correo: string;
  telefono: string;
  ficha: string;
  sexo: string;
  estado: string;
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  isInternalDuplicate?: boolean;
  isDbDuplicate?: boolean;
}

export default function CargaAprendicesPage() {
  // Estado de navegación por pestañas de acción
  const [activeTab, setActiveTab] = useState<"masiva" | "generador" | "individual">("masiva");

  // Datos principales desde la base de datos
  const [fichas, setFichas] = useState<FichaInfo[]>([]);
  const [aprendices, setAprendices] = useState<AprendizItem[]>([]);
  const [stats, setStats] = useState<StatsInfo>({
    totalAprendices: 0,
    totalCompletas: 0,
    totalEnCurso: 0,
    totalFichas: 0,
  });

  // Filtros y paginación
  const [search, setSearch] = useState("");
  const [selectedFichaFilter, setSelectedFichaFilter] = useState("todas");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const initialLoadStarted = useRef(false);
  const lastCriteria = useRef({ search: "", ficha: "todas" });

  // Mensaje de notificación toast/banner
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info" | "warning";
    message: string;
  } | null>(null);

  // ── ESTADOS PARA TAB 1: CARGA MASIVA EXCEL / CSV ──
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelRows, setExcelRows] = useState<ExcelRowPreview[]>([]);
  const [detectedFichaInfo, setDetectedFichaInfo] = useState<{
    numeroFicha: string;
    programa: string;
  } | null>(null);
  const [previewFilter, setPreviewFilter] = useState<"todas" | "validas" | "errores">("todas");
  const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false);

  // ── ESTADOS PARA TAB 2: GENERADOR RÁPIDO ──
  const [genFicha, setGenFicha] = useState<string>("");
  const [genCount, setGenCount] = useState<number>(20);

  // ── ESTADOS PARA TAB 3: REGISTRO INDIVIDUAL ──
  const [singleForm, setSingleForm] = useState({
    documento: "",
    tipoDoc: "CC",
    nombre: "",
    correo: "",
    telefono: "",
    ficha: "",
    sexo: "Hombre",
    fechaNacimiento: "2004-01-01",
  });

  // ── ESTADOS MODAL EDICIÓN DE APRENDIZ ──
  const [editingAprendiz, setEditingAprendiz] = useState<AprendizItem | null>(null);
  const [editForm, setEditForm] = useState({
    nombre: "",
    documento: "",
    tipoDoc: "CC",
    correo: "",
    telefono: "",
    ficha: "",
    sexo: "Hombre",
    fechaNacimiento: "2003-01-01",
  });

  // ── ESTADOS MODAL ELIMINACIÓN DE APRENDIZ ──
  const [deletingAprendiz, setDeletingAprendiz] = useState<AprendizItem | null>(null);

  // ── ESTADOS MODAL ELIMINACIÓN DE FICHA COMPLETA ──
  const [deletingFichaModal, setDeletingFichaModal] = useState<{
    numeroFicha: string;
    programa: string;
    totalAprendices: number;
  } | null>(null);
  const [isDeletingFicha, setIsDeletingFicha] = useState(false);

  // Cargar fichas disponibles
  async function loadFichas(): Promise<void> {
    try {
      const res = await fetch("/api/admin/fichas", { cache: "no-store" });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "No se pudieron cargar las fichas.");
      }

      const listaFichas = Array.isArray(data.fichas) ? data.fichas : [];
      setFichas(listaFichas);
      if (listaFichas.length > 0) {
        if (!genFicha) setGenFicha(listaFichas[0].numeroFicha);
        if (!singleForm.ficha) {
          setSingleForm((prev) => ({ ...prev, ficha: listaFichas[0].numeroFicha }));
        }
      }
    } catch (err) {
      console.error("Error al cargar fichas:", err);
      setLoadError("No se pudo cargar la información, intenta de nuevo.");
    }
  }

  // Cargar aprendices desde Supabase
  async function loadAprendices(
    currentPage = page,
    searchVal = search,
    fichaVal = selectedFichaFilter
  ) {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: "12",
        search: searchVal,
        ficha: fichaVal,
      });
      const res = await fetch(`/api/admin/aprendices?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success) {
        throw new Error(
          data?.error || "No se pudo cargar la información, intenta de nuevo.",
        );
      }

      setLoadError(null);
      setAprendices(data.aprendices || []);
      if (data.pagination) {
        setTotalPages(data.pagination.totalPages || 1);
      }
      if (data.stats) {
        setStats(data.stats);
      }
    } catch (err) {
      console.error("Error al consultar aprendices:", err);
      setLoadError("No se pudo cargar la información, intenta de nuevo.");
      setAprendices([]);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  }

  async function retryLoad() {
    setLoadError(null);
    await loadAprendices(page, search, selectedFichaFilter);
    await loadFichas();
  }

  useEffect(() => {
    if (initialLoadStarted.current) return;
    initialLoadStarted.current = true;

    void (async () => {
      // Primero la tabla (crítico) y luego el filtro de fichas, para que el
      // usuario vea los datos sin esperar la segunda consulta.
      await loadAprendices(1, "", "todas");
      await loadFichas();
    })();
  }, []);

  // Manejo de búsqueda con rebote. La primera carga ya la hace el efecto inicial,
  // por eso se comparan los criterios contra el último valor aplicado.
  useEffect(() => {
    const criteria = { search, ficha: selectedFichaFilter };
    if (
      criteria.search === lastCriteria.current.search &&
      criteria.ficha === lastCriteria.current.ficha
    ) {
      return;
    }
    lastCriteria.current = criteria;

    const timer = setTimeout(() => {
      setPage(1);
      loadAprendices(1, criteria.search, criteria.ficha);
    }, 350);
    return () => clearTimeout(timer);
  }, [search, selectedFichaFilter]);

  function handlePageChange(newPage: number) {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      loadAprendices(newPage, search, selectedFichaFilter);
    }
  }

  // ─────────────────────────────────────────────────────────
  // Descargar plantilla oficial
  // ─────────────────────────────────────────────────────────
  function handleDownloadTemplate() {
    const defaultFicha = fichas[0]?.numeroFicha || "3210115";
    const header = "Tipo de Documento,Número de Documento,Nombre,Apellidos,Celular,Correo Electrónico,Estado\n";
    const rows = [
      `CC,1114000250,JUAN DAVID,QUINTERO LAVERDE,3003173063,jlqexelente10@gmail.com,FORMACIÓN`,
      `TI,1025065478,SANTIAGO,GUZMAN CLAVIJO,3122586630,santiagoguz111@gmail.com,FORMACIÓN`,
      `TI,1034304795,MARIANNA,CANCHALA JIMENEZ,3053868887,mariannacanchala451@gmail.com,FORMACIÓN`,
      `CC,1114309045,HORACIO,ARCINIEGAS ZUÑIGA,3175912622,zunigabravo2@gmail.com,FORMACIÓN`,
    ].join("\n");

    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `plantilla_aprendices_ficha_${defaultFicha}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // ─────────────────────────────────────────────────────────
  // PARSER AVANZADO DE EXCEL (.XLSX / .XLS / .CSV) CON VALIDACIONES
  // ─────────────────────────────────────────────────────────
  async function handleExcelFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setExcelFile(file);
    setFeedback(null);
    setDetectedFichaInfo(null);
    setExcelRows([]);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rawMatrix: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      if (!rawMatrix || rawMatrix.length === 0) {
        setFeedback({
          type: "error",
          message: "El archivo Excel seleccionado está vacío.",
        });
        return;
      }

      // 1. Detectar si es el formato oficial SofiaPlus (ej. Reporte de Aprendices Ficha 3210115 TECAI)
      let headerRowIndex = 0;
      let detectedFichaNum = "";
      let detectedProg = "";

      // Helper para normalizar texto quitando acentos y pasando a minúsculas
      const normalizeStr = (s: string) =>
        String(s || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .trim();

      for (let r = 0; r < Math.min(rawMatrix.length, 10); r++) {
        const rawRow = rawMatrix[r] || [];
        const rowStr = rawRow.map((c: any) => normalizeStr(String(c || ""))).join(" ");
        if (rowStr.includes("ficha de caracterizacion") || rowStr.includes("ficha:")) {
          // Extraer número de ficha y programa (ej: "3210115 - PROGRAMACION DE SOFTWARE .")
          const cellVal = String(rawMatrix[r][2] || rawMatrix[r][1] || "");
          const parts = cellVal.split("-");
          if (parts.length >= 2) {
            detectedFichaNum = parts[0].trim().replace(/\D/g, "");
            detectedProg = parts.slice(1).join("-").trim().replace(/\.$/, "");
          } else {
            detectedFichaNum = cellVal.replace(/\D/g, "");
          }
        }
        if (
          rowStr.includes("tipo de documento") ||
          rowStr.includes("numero de documento") ||
          rowStr.includes("cedula") ||
          rowStr.includes("correo")
        ) {
          headerRowIndex = r;
          break;
        }
      }

      if (detectedFichaNum) {
        setDetectedFichaInfo({
          numeroFicha: detectedFichaNum,
          programa: detectedProg || "PROGRAMACION DE SOFTWARE",
        });
      }

      // Normalizar headers quitando acentos para búsquedas robustas
      const headers = (rawMatrix[headerRowIndex] || []).map((h: any) =>
        normalizeStr(String(h || ""))
      );

      // Localizar índices de columnas de forma precisa y sin colisiones
      // 1. Tipo de Documento: busca 'tipo de documento', 'tipo documento', 'tipo doc' o 'tipo'
      const idxTipoDoc = headers.findIndex((h) =>
        (h.includes("tipo") && (h.includes("doc") || h.includes("ident"))) || h === "tipo" || h === "tipodoc"
      );

      // 2. Número de Documento: busca 'numero', 'cedula', 'identificacion', 'num', 'nro' (excluyendo 'tipo')
      let idxDoc = headers.findIndex((h) =>
        (h.includes("numero") || h.includes("cedula") || h.includes("num") || h.includes("nro")) &&
        !h.includes("tipo")
      );

      // Fallback si la columna se llama solo "documento" o "identificacion"
      if (idxDoc === -1) {
        idxDoc = headers.findIndex((h, idx) => (h.includes("documento") || h.includes("identifica")) && idx !== idxTipoDoc);
      }

      const idxNombre = headers.findIndex(
        (h) => h === "nombre" || h === "nombres" || h.includes("nombre completo") || (h.includes("nombre") && !h.includes("programa") && !h.includes("responsable"))
      );
      const idxApellidos = headers.findIndex((h) => h.includes("apellido"));
      const idxCelular = headers.findIndex(
        (h) => h.includes("celular") || h.includes("telefono") || h.includes("movil")
      );
      const idxCorreo = headers.findIndex(
        (h) => h.includes("correo") || h.includes("email") || h.includes("mail")
      );
      const idxEstado = headers.findIndex((h) => h.includes("estado") && !h.includes("civil"));
      const idxFicha = headers.findIndex((h) => h.includes("ficha") && !h.includes("caracterizacion"));

      const rows: ExcelRowPreview[] = [];
      const seenDocsInFile = new Set<string>();
      const seenEmailsInFile = new Set<string>();
      const docsToCheck: string[] = [];
      const emailsToCheck: string[] = [];

      for (let i = headerRowIndex + 1; i < rawMatrix.length; i++) {
        const row = rawMatrix[i];
        if (!row || row.length === 0 || row.every((c) => c === null || c === undefined || c === "")) {
          continue;
        }

        const rawDoc = String(row[idxDoc >= 0 ? idxDoc : 1] || "").trim();
        const docNumerico = rawDoc.replace(/\D/g, "");

        // Nombre compuesto
        let nombreCompleto = "";
        if (idxNombre >= 0 && idxApellidos >= 0) {
          const nom = String(row[idxNombre] || "").trim();
          const ape = String(row[idxApellidos] || "").trim();
          nombreCompleto = `${nom} ${ape}`.trim();
        } else if (idxNombre >= 0) {
          nombreCompleto = String(row[idxNombre] || "").trim();
        } else {
          nombreCompleto = String(row[2] || "").trim();
        }

        // Tipo Documento normalizado
        let rawTipo = String(row[idxTipoDoc >= 0 ? idxTipoDoc : 0] || "CC").trim().toUpperCase();
        if (rawTipo.includes("TI") || rawTipo.includes("TARJETA")) rawTipo = "TI";
        else if (rawTipo.includes("CE") || rawTipo.includes("EXTRANJER")) rawTipo = "CE";
        else if (rawTipo.includes("PEP")) rawTipo = "PEP";
        else if (rawTipo.includes("PPT")) rawTipo = "PPT";
        else rawTipo = "CC";

        // Celular limpio (10 dígitos colombianos)
        const rawCel = String(row[idxCelular >= 0 ? idxCelular : 4] || "").trim();
        let celNumerico = rawCel.replace(/\D/g, "");
        if (celNumerico.startsWith("57") && celNumerico.length === 12) {
          celNumerico = celNumerico.slice(2);
        }

        const warnings: string[] = [];
        if (!celNumerico) {
          // En exportaciones oficiales de SofiaPlus algunos aprendices no tienen teléfono registrado inicialmente
          celNumerico = "3000000000";
          warnings.push("Sin celular en SofiaPlus (se asignó 3000000000)");
        }

        // Correo
        const correo = String(row[idxCorreo >= 0 ? idxCorreo : 5] || "").trim().toLowerCase();

        // Estado
        const estado = String(row[idxEstado >= 0 ? idxEstado : 6] || "FORMACIÓN").trim().toUpperCase();

        // Ficha
        const rowFicha = String(
          (idxFicha >= 0 ? row[idxFicha] : "") ||
            detectedFichaNum ||
            fichas[0]?.numeroFicha ||
            "3210115"
        ).trim();

        // ── Validaciones por fila ──
        const errors: string[] = [];

        // 1. Cédula numérica válida
        if (!docNumerico || docNumerico.length < 6 || docNumerico.length > 15) {
          errors.push("Cédula no válida (debe ser numérica de 6 a 15 dígitos)");
        }

        // 2. Nombre no vacío
        if (!nombreCompleto || nombreCompleto.length < 3) {
          errors.push("Nombre incompleto");
        }

        // 3. Correo válido
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!correo || !emailRegex.test(correo)) {
          errors.push("Correo electrónico inválido");
        }

        // 4. Celular colombiano (10 dígitos)
        if (celNumerico.length !== 10) {
          errors.push("Celular debe tener 10 dígitos colombianos");
        }

        // 5. Duplicados dentro del mismo archivo
        let isInternalDuplicate = false;
        if (seenDocsInFile.has(docNumerico)) {
          isInternalDuplicate = true;
          errors.push("Cédula duplicada dentro del mismo archivo");
        } else if (docNumerico) {
          seenDocsInFile.add(docNumerico);
          docsToCheck.push(docNumerico);
        }

        if (correo && seenEmailsInFile.has(correo)) {
          isInternalDuplicate = true;
          errors.push("Correo duplicado dentro del mismo archivo");
        } else if (correo) {
          seenEmailsInFile.add(correo);
          emailsToCheck.push(correo);
        }

        rows.push({
          index: i + 1,
          documento: docNumerico || rawDoc,
          tipoDoc: rawTipo,
          nombre: nombreCompleto,
          correo,
          telefono: celNumerico || rawCel,
          ficha: rowFicha,
          sexo: "Hombre",
          estado: estado || "FORMACIÓN",
          isValid: errors.length === 0,
          errors,
          warnings,
          isInternalDuplicate,
        });
      }

      setExcelRows(rows);

      // ── Verificar Duplicados contra la Base de Datos de Supabase ──
      setIsCheckingDuplicates(true);
      try {
        const dupData = await apiClient.post<{
          success: boolean;
          existingDocuments?: string[];
          existingEmails?: string[];
        }>("/aprendices/check-duplicates", {
          documents: docsToCheck,
          emails: emailsToCheck,
        });

        if (dupData.success) {
          const dbDocsSet = new Set(dupData.existingDocuments || []);
          const dbEmailsSet = new Set(dupData.existingEmails || []);

          setExcelRows((prev) =>
            prev.map((r) => {
              const isDbDuplicate =
                dbDocsSet.has(r.documento) || dbEmailsSet.has(r.correo);
              return {
                ...r,
                isDbDuplicate,
              };
            })
          );
        }
      } catch (checkErr) {
        console.warn("No se pudo verificar duplicados en línea:", checkErr);
      } finally {
        setIsCheckingDuplicates(false);
      }

      setFeedback({
        type: "info",
        message: `Se leyeron ${rows.length} registros del archivo. Revisa la validación antes de confirmar la carga.`,
      });
    } catch (err: any) {
      console.error("Error al procesar archivo Excel:", err);
      setFeedback({
        type: "error",
        message: "No se pudo leer el archivo Excel. Verifica que sea un formato válido (.xlsx o .xls).",
      });
    }
  }

  // ─────────────────────────────────────────────────────────
  // Confirmar y subir a Supabase (Upsert en lotes)
  // ─────────────────────────────────────────────────────────
  async function handleConfirmBulkSubmit() {
    const validRows = excelRows.filter((r) => r.isValid && !r.isInternalDuplicate);

    if (validRows.length === 0) {
      setFeedback({
        type: "error",
        message: "No hay filas válidas para cargar.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const data = await apiClient.post<{
        success: boolean;
        message?: string;
        creados: number;
        actualizados: number;
        errores?: string[];
      }>("/aprendices", {
        mode: "bulk",
        aprendices: validRows.map((row) => ({
          documento: row.documento,
          tipoDoc: row.tipoDoc,
          nombre: row.nombre,
          correo: row.correo,
          telefono: row.telefono,
          ficha: row.ficha,
          sexo: row.sexo,
        })),
        fichaNumero: detectedFichaInfo?.numeroFicha || validRows[0]?.ficha,
        programaNombre: detectedFichaInfo?.programa || "",
      });

      const loadedFicha = detectedFichaInfo?.numeroFicha || validRows[0]?.ficha || "todas";
      setFeedback({
        type: "success",
        message: data.message || `¡Carga completada! ${data.creados} nuevos aprendices matriculados en la ficha ${loadedFicha}, ${data.actualizados} registros actualizados.`,
      });
      setExcelFile(null);
      setExcelRows([]);
      setDetectedFichaInfo(null);
      setSelectedFichaFilter(loadedFicha);
      loadFichas();
      loadAprendices(1, "", loadedFicha);
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: safeErrorMessage(err, "No se pudo cargar la información."),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  // ─────────────────────────────────────────────────────────
  // Generador Rápido por Ficha
  // ─────────────────────────────────────────────────────────
  async function handleGenerateSubmit() {
    if (!genFicha) {
      setFeedback({ type: "error", message: "Selecciona una ficha para generar aprendices." });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const data = await apiClient.post<{ success: boolean; message?: string }>(
        "/aprendices",
        {
          mode: "generate",
          fichaNumero: genFicha,
          count: genCount,
        },
      );

      setFeedback({
        type: "success",
        message: data.message || `Se crearon ${genCount} aprendices exitosamente.`,
      });
      loadAprendices(1, search, selectedFichaFilter);
    } catch (err: any) {
      setFeedback({ type: "error", message: safeErrorMessage(err, "No se pudieron generar los registros.") });
    } finally {
      setIsSubmitting(false);
    }
  }

  // ─────────────────────────────────────────────────────────
  // Registro Individual
  // ─────────────────────────────────────────────────────────
  async function handleSingleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!singleForm.documento || !singleForm.nombre) {
      setFeedback({ type: "error", message: "El número de documento y el nombre son obligatorios." });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const data = await apiClient.post<{ success: boolean; message?: string }>(
        "/aprendices",
        {
          mode: "single",
          aprendiz: singleForm,
        },
      );

      setFeedback({
        type: "success",
        message: data.message || "Aprendiz registrado exitosamente.",
      });
      setSingleForm((prev) => ({
        ...prev,
        documento: "",
        nombre: "",
        correo: "",
        telefono: "",
      }));
      loadFichas();
      loadAprendices(1, search, selectedFichaFilter);
    } catch (err: any) {
      setFeedback({ type: "error", message: safeErrorMessage(err, "No se pudo guardar la información.") });
    } finally {
      setIsSubmitting(false);
    }
  }

  // ─────────────────────────────────────────────────────────
  // EDICIÓN DE APRENDIZ (MODAL)
  // ─────────────────────────────────────────────────────────
  function handleOpenEdit(ap: AprendizItem) {
    setEditingAprendiz(ap);
    setEditForm({
      nombre: ap.nombreCompleto,
      documento: ap.documento,
      tipoDoc: ap.tipoDocumento || "CC",
      correo: ap.correo,
      telefono: ap.telefono === "No registrado" ? "" : ap.telefono,
      ficha: ap.ficha === "Sin Ficha" ? fichas[0]?.numeroFicha || "" : ap.ficha,
      sexo: ap.sexo || "Hombre",
      fechaNacimiento: "2003-01-01",
    });
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingAprendiz) return;

    setIsSubmitting(true);
    try {
      const data = await apiClient.put<{ success: boolean; message?: string }>(
        `/aprendices/${encodeURIComponent(editingAprendiz.id)}`,
        {
          documento: editForm.documento,
          tipoDoc: editForm.tipoDoc,
          nombre: editForm.nombre,
          correo: editForm.correo,
          telefono: editForm.telefono,
          ficha: editForm.ficha,
          sexo: editForm.sexo,
          fechaNacimiento: editForm.fechaNacimiento,
        },
      );

      setFeedback({
        type: "success",
        message: data.message || "Datos del aprendiz actualizados.",
      });
      setEditingAprendiz(null);
      loadAprendices(page, search, selectedFichaFilter);
    } catch (err: any) {
      setFeedback({ type: "error", message: safeErrorMessage(err, "No se pudieron guardar los cambios.") });
    } finally {
      setIsSubmitting(false);
    }
  }

  // ─────────────────────────────────────────────────────────
  // ELIMINACIÓN DE APRENDIZ INDIVIDUAL (CON CONFIRMACIÓN)
  // ─────────────────────────────────────────────────────────
  async function handleConfirmDeleteAprendiz() {
    if (!deletingAprendiz) return;

    setIsSubmitting(true);
    try {
      const data = await apiClient.delete<{ success: boolean; message?: string }>(
        `/aprendices?documento=${encodeURIComponent(deletingAprendiz.documento)}`,
      );

      setFeedback({
        type: "success",
        message: data.message || "Aprendiz eliminado correctamente.",
      });
      setDeletingAprendiz(null);
      loadFichas();
      loadAprendices(page, search, selectedFichaFilter);
    } catch (err: any) {
      setFeedback({ type: "error", message: safeErrorMessage(err, "No se pudo completar la eliminación.") });
    } finally {
      setIsSubmitting(false);
    }
  }

  // ─────────────────────────────────────────────────────────
  // ELIMINACIÓN DE FICHA COMPLETA (CON CONFIRMACIÓN Y CONTEO)
  // ─────────────────────────────────────────────────────────
  async function handleOpenDeleteFichaModal(numeroFicha: string) {
    if (!numeroFicha) {
      setFeedback({
        type: "warning",
        message: "Selecciona una ficha para eliminar.",
      });
      return;
    }

    try {
      // Consultar vista previa de cuántos aprendices se eliminarán
      const data = await apiClient.delete<{
        success: boolean;
        numeroFicha: string;
        programa: string;
        totalAprendices: number;
      }>(
        `/fichas?numeroFicha=${encodeURIComponent(numeroFicha)}&preview=true`,
      );

      setDeletingFichaModal({
        numeroFicha: data.numeroFicha,
        programa: data.programa,
        totalAprendices: data.totalAprendices,
      });
    } catch {
      setFeedback({ type: "error", message: "Error al consultar la ficha." });
    }
  }

  async function handleConfirmDeleteFicha() {
    if (!deletingFichaModal) return;

    setIsDeletingFicha(true);
    try {
      const data = await apiClient.delete<{ success: boolean; message?: string }>(
        `/fichas?numeroFicha=${encodeURIComponent(deletingFichaModal.numeroFicha)}`,
      );

      setFeedback({
        type: "success",
        message: data.message || `Ficha ${deletingFichaModal.numeroFicha} eliminada con éxito.`,
      });
      setDeletingFichaModal(null);
      setSelectedFichaFilter("todas");
      loadFichas();
      loadAprendices(1, search, "todas");
    } catch (err: any) {
      setFeedback({ type: "error", message: safeErrorMessage(err, "No se pudo guardar la información.") });
    } finally {
      setIsDeletingFicha(false);
    }
  }

  // Filtrado de la vista previa de Excel
  const filteredExcelRows = useMemo(() => {
    if (previewFilter === "validas") {
      return excelRows.filter((r) => r.isValid && !r.isInternalDuplicate);
    }
    if (previewFilter === "errores") {
      return excelRows.filter((r) => !r.isValid || r.isInternalDuplicate || r.isDbDuplicate);
    }
    return excelRows;
  }, [excelRows, previewFilter]);

  const validRowsCount = useMemo(
    () => excelRows.filter((r) => r.isValid && !r.isInternalDuplicate).length,
    [excelRows]
  );
  const errorRowsCount = useMemo(
    () => excelRows.filter((r) => !r.isValid || r.isInternalDuplicate).length,
    [excelRows]
  );
  const duplicateDbCount = useMemo(
    () => excelRows.filter((r) => r.isDbDuplicate).length,
    [excelRows]
  );

  return (
    <div className="flex-1 bg-[#edf5f7] p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full font-primary">
      {/* ── Banner Superior Institucional ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-sena-green via-[#007a3d] to-sena-green-dark p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-md">
              <Database className="h-3.5 w-3.5 text-sena-yellow" />
              <span>Registrados en el sistema</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Carga y Gestión Masiva de Aprendices
            </h1>
            <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-relaxed">
              Importa fichas completas desde Excel (.xlsx / .xls de SofiaPlus), valida datos por fila, edita aprendices, elimina registros o fichas completas y los guarda automáticamente en el sistema.
            </p>
          </div>

          {/* Botones de acción rápida */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-sm font-bold text-white transition-all backdrop-blur-md border border-white/20 hover:scale-105 active:scale-95 shadow-sm cursor-pointer"
            >
              <Download className="h-4 w-4 text-sena-yellow" />
              <span>Plantilla Excel / CSV</span>
            </button>
            <button
              onClick={() => {
                loadFichas();
                loadAprendices(page, search, selectedFichaFilter);
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-white text-sena-green-dark hover:bg-slate-50 px-4 py-2.5 text-sm font-bold transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
              <span>Sincronizar</span>
            </button>
          </div>
        </div>

        {/* Patrón decorativo de fondo */}
        <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-white/5 pointer-events-none blur-2xl" />
      </div>

      {/* ── Métricas en Vivo de Supabase ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Aprendices</p>
            <h3 className="text-2xl font-black text-sena-navy mt-1">{stats.totalAprendices}</h3>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Registrados en el sistema</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-sena-green flex items-center justify-center shrink-0">
            <Users className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Fichas Activas</p>
            <h3 className="text-2xl font-black text-sena-navy mt-1">{fichas.length || stats.totalFichas}</h3>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Programas matriculados</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <GraduationCap className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Formularios Completos</p>
            <h3 className="text-2xl font-black text-sena-navy mt-1">{stats.totalCompletas}</h3>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Con radicado asignado</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-sena-green flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">En Diligenciamiento</p>
            <h3 className="text-2xl font-black text-sena-navy mt-1">{stats.totalEnCurso}</h3>
            <p className="text-[11px] text-amber-600 font-semibold mt-0.5">En curso / borrador</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* ── Feedback Banner ── */}
      {feedback && (
        <div
          className={`rounded-2xl p-4 flex items-center gap-3 shadow-sm transition-all ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : feedback.type === "error"
              ? "bg-red-50 text-red-800 border border-red-200"
              : feedback.type === "warning"
              ? "bg-amber-50 text-amber-800 border border-amber-200"
              : "bg-blue-50 text-blue-800 border border-blue-200"
          }`}
        >
          {feedback.type === "success" && <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />}
          {feedback.type === "error" && <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />}
          {feedback.type === "warning" && <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />}
          {feedback.type === "info" && <Sparkles className="h-5 w-5 text-blue-600 shrink-0" />}
          <p className="text-sm font-medium flex-1">{feedback.message}</p>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-lg hover:bg-black/5"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* ── Panel de Métodos de Carga ── */}
      <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100">
        {/* Pestañas */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-4">
          <button
            onClick={() => setActiveTab("masiva")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all cursor-pointer ${
              activeTab === "masiva"
                ? "bg-sena-green text-white shadow-md shadow-sena-green/20"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Importar desde Excel (.xlsx / .xls)</span>
          </button>

          <button
            onClick={() => setActiveTab("generador")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all cursor-pointer ${
              activeTab === "generador"
                ? "bg-sena-green text-white shadow-md shadow-sena-green/20"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Zap className="h-4 w-4 text-sena-yellow" />
            <span>Generador Rápido por Ficha</span>
          </button>

          <button
            onClick={() => setActiveTab("individual")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all cursor-pointer ${
              activeTab === "individual"
                ? "bg-sena-green text-white shadow-md shadow-sena-green/20"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span>Registro Individual</span>
          </button>
        </div>

        {/* ── Contenido Pestaña 1: Importar desde Excel (.xlsx / .xls / SofiaPlus) ── */}
        {activeTab === "masiva" && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              {/* Dropzone Excel */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Cargar archivo Excel (.xlsx / .xls de SofiaPlus o CSV)
                </label>
                <div className="relative border-2 border-dashed border-slate-200 hover:border-sena-green rounded-2xl p-6 text-center bg-slate-50/50 hover:bg-emerald-50/30 transition-all flex flex-col items-center justify-center cursor-pointer">
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleExcelFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="h-14 w-14 rounded-full bg-emerald-100 text-sena-green flex items-center justify-center mb-3">
                    <FileUp className="h-7 w-7" />
                  </div>
                  <h4 className="text-sm font-bold text-sena-navy">
                    {excelFile ? excelFile.name : "Haz clic para subir o arrastra tu archivo Excel aquí"}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    {excelFile
                      ? `${(excelFile.size / 1024).toFixed(1)} KB — ${excelRows.length} aprendices leídos`
                      : "Admite archivos oficiales de SofiaPlus (.xls) y plantillas .xlsx con: correo, nombre, cédula, tipo de documento, celular y estado."}
                  </p>
                </div>
              </div>

              {/* Parámetros detectados y botón de confirmación */}
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-4">
                <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles size={14} className="text-sena-green" />
                  <span>Ficha Detectada</span>
                </h4>

                {detectedFichaInfo ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900">
                    <p className="font-extrabold text-sm text-sena-green-dark">
                      Ficha {detectedFichaInfo.numeroFicha}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-800 mt-0.5">
                      {detectedFichaInfo.programa}
                    </p>
                    <p className="text-[10.5px] text-emerald-700 font-semibold mt-2 pt-2 border-t border-emerald-200/60 flex items-center gap-1">
                      <span>🔑</span>
                      <span>
                        <strong>Clave inicial de acceso:</strong> Su número de documento o su primer nombre.
                      </span>
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Si el archivo no incluye la ficha en su encabezado, se asignará a la ficha predeterminada.
                  </p>
                )}

                {/* Resumen de validación previa */}
                {excelRows.length > 0 && (
                  <div className="space-y-1.5 pt-1 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Total filas:</span>
                      <strong className="font-bold">{excelRows.length}</strong>
                    </div>
                    <div className="flex justify-between text-emerald-700">
                      <span>Válidas para guardar:</span>
                      <strong className="font-bold">{validRowsCount}</strong>
                    </div>
                    {errorRowsCount > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>Con errores:</span>
                        <strong className="font-bold">{errorRowsCount}</strong>
                      </div>
                    )}
                    {duplicateDbCount > 0 && (
                      <div className="flex justify-between text-amber-700">
                        <span>Ya registrados en el sistema:</span>
                        <strong className="font-bold">{duplicateDbCount}</strong>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2">
                  <button
                    onClick={handleConfirmBulkSubmit}
                    disabled={isSubmitting || validRowsCount === 0}
                    className={`w-full py-3 px-4 rounded-xl font-bold text-xs sm:text-sm text-white flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer ${
                      validRowsCount > 0 && !isSubmitting
                        ? "bg-sena-green hover:bg-sena-green-dark hover:scale-[1.02] active:scale-[0.98]"
                        : "bg-slate-300 cursor-not-allowed opacity-60"
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Guardando...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" />
                        <span>Guardar {validRowsCount} aprendices válidos</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* ── Vista Previa Detallada de Filas con Errores y Duplicados ── */}
            {excelRows.length > 0 && (
              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-sm space-y-0">
                {/* Header de la vista previa con filtros */}
                <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Vista Previa de Validación ({excelRows.length} registros)
                    </span>
                    {isCheckingDuplicates && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-blue-600 font-semibold">
                        <RefreshCw size={11} className="animate-spin" />
                        Verificando...
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewFilter("todas")}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        previewFilter === "todas"
                          ? "bg-slate-800 text-white"
                          : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                      }`}
                    >
                      Todas ({excelRows.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewFilter("validas")}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        previewFilter === "validas"
                          ? "bg-emerald-600 text-white"
                          : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                      }`}
                    >
                      Válidas ({validRowsCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewFilter("errores")}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        previewFilter === "errores"
                          ? "bg-red-600 text-white"
                          : "bg-red-100 text-red-800 hover:bg-red-200"
                      }`}
                    >
                      Observaciones / Errores ({errorRowsCount + duplicateDbCount})
                    </button>
                  </div>
                </div>

                {/* Tabla de registros */}
                <div className="overflow-x-auto max-h-80 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100/80 text-slate-600 font-bold border-b border-slate-200 sticky top-0 z-10">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Estado Fila</th>
                        <th className="py-2.5 px-3">Documento</th>
                        <th className="py-2.5 px-3">Nombre Completo</th>
                        <th className="py-2.5 px-3">Correo</th>
                        <th className="py-2.5 px-3">Celular</th>
                        <th className="py-2.5 px-3">Estado Matrícula</th>
                        <th className="py-2.5 px-3">Observaciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {filteredExcelRows.map((row) => (
                        <tr
                          key={row.index}
                          className={`hover:bg-slate-50 transition-colors ${
                            !row.isValid
                              ? "bg-red-50/40"
                              : row.isDbDuplicate
                              ? "bg-amber-50/30"
                              : ""
                          }`}
                        >
                          <td className="py-2 px-3 text-slate-400 font-mono text-[11px]">
                            {row.index}
                          </td>
                          <td className="py-2 px-3">
                            {row.isValid && !row.isInternalDuplicate ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                                <Check size={11} strokeWidth={3} />
                                Válida
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
                                <X size={11} strokeWidth={3} />
                                Error
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 font-mono font-bold text-sena-navy">
                            <span className="text-[10px] text-slate-500 bg-slate-100 px-1 py-0.5 rounded mr-1">
                              {row.tipoDoc}
                            </span>
                            {row.documento}
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-800">
                            {row.nombre}
                          </td>
                          <td className="py-2 px-3">{row.correo}</td>
                          <td className="py-2 px-3 font-mono">{row.telefono}</td>
                          <td className="py-2 px-3">
                            <span className="bg-slate-100 text-slate-700 font-bold text-[10px] px-2 py-0.5 rounded">
                              {row.estado}
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            {row.errors.length > 0 ? (
                              <p className="text-[11px] font-semibold text-red-600 leading-tight">
                                {row.errors.join(", ")}
                              </p>
                            ) : row.warnings && row.warnings.length > 0 ? (
                              <p className="text-[11px] font-medium text-amber-700 leading-tight">
                                ℹ️ {row.warnings.join(", ")}
                              </p>
                            ) : row.isDbDuplicate ? (
                              <p className="text-[11px] font-semibold text-amber-700 leading-tight">
                                Ya existe en BD (se actualizará)
                              </p>
                            ) : (
                              <p className="text-[11px] font-medium text-emerald-600">
                                Lista para insertar
                              </p>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Contenido Pestaña 2: Generador Rápido por Ficha ── */}
        {activeTab === "generador" && (
          <div className="mt-6 max-w-3xl space-y-6">
            <div className="rounded-2xl bg-amber-50/60 border border-amber-200/80 p-4 flex items-start gap-3">
              <Zap className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                <p className="font-bold">Generación instantánea de decenas de aprendices de prueba</p>
                <p className="mt-0.5">
                  Esta herramienta genera automáticamente registros realistas de aprendices colombianos (con nombres completos, cédula/tarjeta, correos institucionales `@misena.edu.co` y teléfonos) y los matricula de inmediato en la ficha seleccionada.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Seleccionar Ficha y Programa
                </label>
                <select
                  value={genFicha}
                  onChange={(e) => setGenFicha(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-sena-navy outline-none focus:border-sena-green focus:ring-2 focus:ring-sena-green/20"
                >
                  {fichas.map((f) => (
                    <option key={f.id} value={f.numeroFicha}>
                      {f.numeroFicha} — {f.programa} ({f.totalAprendices} actuales)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Cantidad de Aprendices a Generar
                </label>
                <div className="flex items-center gap-2">
                  {[10, 20, 30, 50].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setGenCount(num)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                        genCount === num
                          ? "bg-sena-green text-white border-sena-green shadow-sm"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      +{num}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleGenerateSubmit}
              disabled={isSubmitting || !genFicha}
              className="py-3 px-6 rounded-xl font-bold text-sm text-white bg-sena-green hover:bg-sena-green-dark shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Generando {genCount} aprendices...</span>
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 text-sena-yellow" />
                  <span>Generar y cargar {genCount} aprendices</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* ── Contenido Pestaña 3: Registro Individual ── */}
        {activeTab === "individual" && (
          <form onSubmit={handleSingleSubmit} className="mt-6 space-y-4 max-w-4xl">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Tipo de Documento
                </label>
                <select
                  value={singleForm.tipoDoc}
                  onChange={(e) => setSingleForm({ ...singleForm, tipoDoc: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-sena-green"
                >
                  <option value="CC">Cédula de Ciudadanía (CC)</option>
                  <option value="TI">Tarjeta de Identidad (TI)</option>
                  <option value="CE">Cédula de Extranjería (CE)</option>
                  <option value="PPT">Permiso Protección Temporal (PPT)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Número de Documento *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: 1098765432"
                  value={singleForm.documento}
                  onChange={(e) => setSingleForm({ ...singleForm, documento: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-sena-green"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Laura Sofía Gómez"
                  value={singleForm.nombre}
                  onChange={(e) => setSingleForm({ ...singleForm, nombre: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-sena-green"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Ficha de Formación
                </label>
                <select
                  value={singleForm.ficha}
                  onChange={(e) => setSingleForm({ ...singleForm, ficha: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-sena-green"
                >
                  {fichas.map((f) => (
                    <option key={f.id} value={f.numeroFicha}>
                      {f.numeroFicha} — {f.programa}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  placeholder="ejemplo@misena.edu.co"
                  value={singleForm.correo}
                  onChange={(e) => setSingleForm({ ...singleForm, correo: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-sena-green"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Teléfono / Celular
                </label>
                <input
                  type="tel"
                  placeholder="Ej: 3101234567"
                  value={singleForm.telefono}
                  onChange={(e) => setSingleForm({ ...singleForm, telefono: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-sena-green"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Género / Sexo
                </label>
                <select
                  value={singleForm.sexo}
                  onChange={(e) => setSingleForm({ ...singleForm, sexo: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-sena-green"
                >
                  <option value="Hombre">Hombre</option>
                  <option value="Mujer">Mujer</option>
                  <option value="Intersexual">Intersexual</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Fecha de Nacimiento
                </label>
                <input
                  type="date"
                  value={singleForm.fechaNacimiento}
                  onChange={(e) => setSingleForm({ ...singleForm, fechaNacimiento: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-sena-green"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="py-2.5 px-6 rounded-xl font-bold text-sm text-white bg-sena-green hover:bg-sena-green-dark shadow-md transition-all flex items-center gap-2 disabled:bg-slate-300 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    <span>Guardar aprendiz</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ── Tabla de Aprendices en Supabase con Acciones de Edición y Eliminación ── */}
      <div className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden">
        {/* Barra de Filtros, Búsqueda y Acción de Ficha */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex-1 relative">
            <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por documento, nombre o correo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm font-medium outline-none focus:border-sena-green focus:bg-white transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 rounded-2xl border border-slate-200 px-3 py-1.5">
              <Filter className="h-4 w-4 text-slate-400 shrink-0" />
              <select
                value={selectedFichaFilter}
                onChange={(e) => setSelectedFichaFilter(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="todas">Todas las Fichas ({fichas.length})</option>
                {fichas.map((f) => (
                  <option key={f.id} value={f.numeroFicha}>
                    Ficha {f.numeroFicha} — {f.programa}
                  </option>
                ))}
              </select>
            </div>

            {/* Botón para eliminar ficha seleccionada o todas */}
            {selectedFichaFilter !== "todas" ? (
              <button
                type="button"
                onClick={() => handleOpenDeleteFichaModal(selectedFichaFilter)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-all cursor-pointer shadow-xs"
                title="Eliminar la ficha completa y todos sus aprendices matriculados"
              >
                <Trash2 size={13} />
                <span>Eliminar Ficha {selectedFichaFilter}</span>
              </button>
            ) : fichas.length > 0 ? (
              <button
                type="button"
                onClick={() => handleOpenDeleteFichaModal("todas")}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-all cursor-pointer shadow-xs"
                title="Eliminar todas las fichas y aprendices para cargar una nueva"
              >
                <Trash2 size={13} />
                <span>Vaciar Todas las Fichas</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Banner Informativo de Credenciales para Manuales y Aprendices */}
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50/90 via-teal-50/70 to-white p-4 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Key size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs sm:text-sm font-extrabold text-sena-navy">
                  Credenciales de Acceso Asignadas a los Aprendices
                </h4>
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                  Activadas
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Cada aprendiz inicia sesión con su <strong>Número de Documento</strong>. Su contraseña predeterminada es su <strong>mismo documento</strong> (ej: <code className="font-mono font-bold text-emerald-800">{aprendices[0]?.documento || "1114000250"}</code>) o su <strong>primer nombre</strong> (ej: <code className="font-bold text-emerald-800">{aprendices[0]?.nombreCompleto?.split(' ')[0] || "JUAN"}</code>).
              </p>
            </div>
          </div>
          <div className="bg-white/90 border border-emerald-200/80 rounded-xl px-3.5 py-2 text-right shrink-0">
            <p className="text-[10px] text-slate-500 font-bold uppercase">Formato institucional</p>
            <p className="text-xs font-mono font-black text-emerald-900">Usuario = Cédula / TI</p>
          </div>
        </div>

        {loadError && (
          <div className="mx-4 mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-left sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <p className="text-sm font-semibold text-red-800">{loadError}</p>
            </div>
            <button
              type="button"
              onClick={() => void retryLoad()}
              disabled={isLoading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
              Reintentar
            </button>
          </div>
        )}

        {/* Tabla Responsive */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#f8fafc] text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-5">Aprendiz</th>
                <th className="py-3.5 px-5">Ficha y Programa</th>
                <th className="py-3.5 px-5">Contacto</th>
                <th className="py-3.5 px-5 text-center">Estado Caracterización</th>
                <th className="py-3.5 px-5 text-right">Radicado</th>
                <th className="py-3.5 px-5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-sena-green mb-2" />
                    <span className="text-sm font-semibold">Cargando registros...</span>
                  </td>
                </tr>
              ) : loadError && aprendices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <AlertCircle className="h-8 w-8 mx-auto text-red-400 mb-2" />
                    <p className="text-sm font-semibold text-red-700">{loadError}</p>
                    <button
                      type="button"
                      onClick={() => void retryLoad()}
                      disabled={isLoading}
                      className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                      Reintentar
                    </button>
                  </td>
                </tr>
              ) : aprendices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Users className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    <p className="text-sm font-semibold text-slate-600">No se encontraron aprendices con ese criterio.</p>
                    <p className="text-xs text-slate-400 mt-1">Usa la importación de Excel o el generador para agregar nuevos registros.</p>
                  </td>
                </tr>
              ) : (
                aprendices.map((ap) => (
                  <tr key={ap.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Columna Aprendiz con Credenciales Visibles */}
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-sena-green/10 to-sena-green/20 text-sena-green font-black flex items-center justify-center shrink-0 text-sm">
                          {ap.nombreCompleto.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-sena-navy leading-tight">{ap.nombreCompleto}</p>
                          <p className="text-xs font-medium text-slate-400 font-mono mt-0.5">
                            <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded mr-1 font-sans text-[10px] font-bold">
                              {ap.tipoDocumento}
                            </span>
                            {ap.documento} • {ap.sexo}
                          </p>
                          {/* Clave de Acceso Visible para el Administrador */}
                          <div className="inline-flex items-center gap-1.5 mt-1.5 bg-emerald-50 border border-emerald-200/70 rounded-md px-2 py-0.5 text-[10px] text-emerald-900">
                            <Key size={10} className="text-emerald-700 shrink-0" />
                            <span>
                              Clave login: <strong className="font-mono text-emerald-950">{ap.documento}</strong> ó <strong className="text-emerald-950">{ap.nombreCompleto.split(' ')[0]}</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Columna Ficha y Programa */}
                    <td className="py-3.5 px-5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sena-green bg-emerald-50 px-2 py-0.5 rounded-md">
                        <BookOpen className="h-3 w-3" />
                        Ficha {ap.ficha}
                      </span>
                      <p className="text-xs font-medium text-slate-600 mt-1 truncate max-w-xs">{ap.programa}</p>
                    </td>

                    {/* Columna Contacto */}
                    <td className="py-3.5 px-5 text-xs">
                      <p className="font-medium text-slate-700 truncate max-w-xs">{ap.correo}</p>
                      <p className="text-slate-400 font-mono mt-0.5">{ap.telefono}</p>
                    </td>

                    {/* Columna Estado Caracterización */}
                    <td className="py-3.5 px-5 text-center">
                      {ap.estadoCaracterizacion === "completa" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-bold">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Completa
                        </span>
                      ) : ap.estadoCaracterizacion === "en_curso" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-bold">
                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                          En curso
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-600 px-3 py-1 text-xs font-bold">
                          Pendiente
                        </span>
                      )}
                    </td>

                    {/* Columna Radicado */}
                    <td className="py-3.5 px-5 text-right text-xs">
                      {ap.radicado ? (
                        <span className="font-mono font-bold text-sena-navy block">{ap.radicado}</span>
                      ) : (
                        <span className="text-slate-400 italic block">Sin radicar</span>
                      )}
                      <span className="text-slate-400 text-[11px]">
                        {new Date(ap.fechaCreacion).toLocaleDateString("es-CO", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </td>

                    {/* Columna Acciones (Ver Resultados, Editar, Eliminar) */}
                    <td className="py-3.5 px-5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Link
                          href={`/admin/resultados/${ap.documento}`}
                          className="h-8 w-8 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-sena-green flex items-center justify-center transition-colors"
                          title="Ver Detalle de Resultados y Formulario"
                        >
                          <Eye size={15} />
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleOpenEdit(ap)}
                          className="h-8 w-8 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 flex items-center justify-center transition-colors cursor-pointer"
                          title="Editar datos del aprendiz"
                        >
                          <Pencil size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingAprendiz(ap)}
                          className="h-8 w-8 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition-colors cursor-pointer"
                          title="Desactivar aprendiz"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Página <strong className="text-sena-navy">{page}</strong> de{" "}
            <strong className="text-sena-navy">{totalPages}</strong> (Total: {stats.totalAprendices} aprendices)
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1 || isLoading}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 py-1 rounded-lg bg-slate-100 font-bold text-slate-700">
              {page}
            </span>
            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages || isLoading}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          MODAL: EDITAR APRENDIZ (TAREA 2)
      ══════════════════════════════════════════════════════════════════════ */}
      {editingAprendiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Pencil size={18} />
                </div>
                <h3 className="text-base font-black text-sena-navy">
                  Editar Datos del Aprendiz
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingAprendiz(null)}
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Nombre Completo</label>
                  <input
                    type="text"
                    required
                    value={editForm.nombre}
                    onChange={(e) => setEditForm({ ...editForm, nombre: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-sena-green"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Número de Documento</label>
                  <input
                    type="text"
                    disabled
                    value={editForm.documento}
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-mono font-bold text-slate-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Tipo de Documento</label>
                  <select
                    value={editForm.tipoDoc}
                    onChange={(e) => setEditForm({ ...editForm, tipoDoc: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-sena-green"
                  >
                    <option value="CC">Cédula de Ciudadanía (CC)</option>
                    <option value="TI">Tarjeta de Identidad (TI)</option>
                    <option value="CE">Cédula de Extranjería (CE)</option>
                    <option value="PPT">Permiso por Protección Temporal (PPT)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Ficha Asignada</label>
                  <select
                    value={editForm.ficha}
                    onChange={(e) => setEditForm({ ...editForm, ficha: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-sena-green"
                  >
                    {fichas.map((f) => (
                      <option key={f.id} value={f.numeroFicha}>
                        {f.numeroFicha} — {f.programa}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    value={editForm.correo}
                    onChange={(e) => setEditForm({ ...editForm, correo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-sena-green"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Teléfono / Celular</label>
                  <input
                    type="tel"
                    value={editForm.telefono}
                    onChange={(e) => setEditForm({ ...editForm, telefono: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-sena-green"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Género</label>
                  <select
                    value={editForm.sexo}
                    onChange={(e) => setEditForm({ ...editForm, sexo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-sena-green"
                  >
                    <option value="Hombre">Hombre</option>
                    <option value="Mujer">Mujer</option>
                    <option value="Intersexual">Intersexual</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAprendiz(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-sena-green hover:bg-sena-green-dark text-white font-bold text-xs shadow-sm cursor-pointer"
                >
                  {isSubmitting ? "Guardando..." : "Guardar Cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          MODAL: ELIMINAR APRENDIZ CON CONFIRMACIÓN (TAREA 2)
      ══════════════════════════════════════════════════════════════════════ */}
      {deletingAprendiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-black text-sena-navy">
                ¿Desactivar aprendiz?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Estás a punto de desactivar a{" "}
                <strong className="text-slate-800">{deletingAprendiz.nombreCompleto}</strong> con
                documento{" "}
                <span className="font-mono font-bold text-sena-navy">
                  {deletingAprendiz.documento}
                </span>
                . El aprendiz quedará inactivo y su historial de caracterización se conservará para auditoría.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingAprendiz(null)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteAprendiz}
                disabled={isSubmitting}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-sm cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? "Eliminando..." : "Sí, Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          MODAL: ELIMINAR FICHA COMPLETA CON CONTEO (TAREA 2)
      ══════════════════════════════════════════════════════════════════════ */}
      {deletingFichaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-red-200 space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={28} />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-black text-red-950">
                Confirmar Eliminación de Ficha Completa
              </h3>
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-900 text-left space-y-1.5">
                <p>
                  <strong>Ficha:</strong> {deletingFichaModal.numeroFicha}
                </p>
                <p>
                  <strong>Programa:</strong> {deletingFichaModal.programa}
                </p>
                <p className="pt-1 text-sm font-black text-red-700">
                  ⚠️ Se desactivarán {deletingFichaModal.totalAprendices} aprendices matriculados en esta ficha.
                </p>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed pt-1">
                Esta acción eliminará la ficha y desactivará sus aprendices. El historial de auditoría y las caracterizaciones se conservan.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingFichaModal(null)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteFicha}
                disabled={isDeletingFicha}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md cursor-pointer disabled:opacity-60"
              >
                {isDeletingFicha ? "Eliminando Ficha..." : `Eliminar Ficha y Desactivar ${deletingFichaModal.totalAprendices} Aprendices`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
