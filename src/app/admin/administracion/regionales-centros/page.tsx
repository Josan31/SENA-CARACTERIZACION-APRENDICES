"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileUp, ListChecks, TriangleAlert, X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { BackButton } from "@/components/admin/BackButton";

interface ErrorLinea {
  linea: number;
  regional?: string;
  centro?: string;
  motivo: string;
}

interface ResultadoImportacion {
  ok: boolean;
  dryRun: boolean;
  totalLineas: number;
  regionalesACrear: string[];
  regionalesExistentes: string[];
  centrosACrear: { regional: string; centro: string }[];
  centrosExistentes: { regional: string; centro: string }[];
  errores: ErrorLinea[];
}

const MAX_CSV_BYTES = 256 * 1024;
const PLANTILLA = `regional,centro`;

export default function RegionalesCentrosPage() {
  const [csv, setCsv] = useState("");
  const [nombreArchivo, setNombreArchivo] = useState("");
  const [resultado, setResultado] = useState<ResultadoImportacion | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function onArchivo(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setMensaje("");
    if (archivo.size > MAX_CSV_BYTES) {
      setMensaje("El CSV no puede superar 256 KB.");
      return;
    }
    setNombreArchivo(archivo.name);
    setCsv(await archivo.text());
  }

  async function enviar(dryRun: boolean) {
    setMensaje("");
    setResultado(null);
    if (csv.trim() === "") {
      setMensaje("Elige un archivo CSV o pega el contenido.");
      return;
    }
    if (new Blob([csv]).size > MAX_CSV_BYTES) {
      setMensaje("El CSV no puede superar 256 KB.");
      return;
    }
    try {
      setEnviando(true);
      const res = await apiClient.post<ResultadoImportacion>("/regional-centro/importar-csv", { csv, dryRun });
      setResultado(res);
      if (!res.ok) setMensaje("Revisa los errores por línea. No se guardó nada.");
      else if (dryRun) setMensaje("Simulación lista. Revisa qué se crearía antes de importar.");
      else setMensaje("Importación realizada. Quedó un registro en el historial.");
    } catch (err) {
      setMensaje(err instanceof Error ? err.message : "No se pudo importar el CSV.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 p-4 sm:p-8">
      <div className="flex flex-wrap items-center gap-4">
        <BackButton href="/admin/administracion" label="Volver a Administración" />
        <div>
          <h1 className="text-2xl font-black tracking-tight text-sena-navy">Regional / Centro de formación</h1>
          <p className="mt-1 text-sm font-medium text-gray-500">Carga la lista oficial por CSV. No se agregan datos inventados.</p>
        </div>
      </div>

      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold text-sena-navy">Formato del CSV</h2>
        <pre className="mt-3 overflow-x-auto rounded-xl bg-gray-50 p-4 text-xs text-slate-700">{PLANTILLA}</pre>
        <p className="mt-3 text-xs font-medium text-slate-500">
          Una fila por Centro. `regional,centro`. Coincidencia exacta; los nombres vacíos o repetidos se reportan por línea. Máximo 256 KB y 500 líneas. Solo administrador.
        </p>
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <label className="block text-xs font-bold uppercase tracking-wide text-sena-navy" htmlFor="csv-regional-centro">
          Archivo CSV
        </label>
        <input
          id="csv-regional-centro"
          type="file"
          accept=".csv,text/csv"
          onChange={onArchivo}
          className="mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm"
        />
        {nombreArchivo && <p className="mt-2 text-xs font-semibold text-slate-500">{nombreArchivo}</p>}
        <label className="mt-4 block text-xs font-bold uppercase tracking-wide text-sena-navy" htmlFor="csv-texto">
          O pega el contenido
        </label>
        <textarea
          id="csv-texto"
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          rows={10}
          className="mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 font-mono text-sm outline-none focus:border-sena-green"
          placeholder={PLANTILLA}
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={enviando}
            onClick={() => enviar(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-sena-green/30 bg-white px-4 py-2.5 text-sm font-bold text-sena-green hover:bg-emerald-50 disabled:opacity-50"
          >
            <ListChecks size={15} /> Simular (sin guardar)
          </button>
          <button
            type="button"
            disabled={enviando}
            onClick={() => enviar(false)}
            className="inline-flex items-center gap-2 rounded-xl bg-sena-green px-4 py-2.5 text-sm font-bold text-white hover:bg-sena-green-dark disabled:opacity-50"
          >
            <FileUp size={15} /> Importar
          </button>
          <button type="button" onClick={() => { setCsv(""); setResultado(null); setMensaje(""); }} className="rounded-xl px-3 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-50">
            <X size={15} />
          </button>
        </div>
      </section>

      {mensaje && (
        <p className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700" role="status">
          {resultado?.ok && !mensaje.startsWith("Revisa") ? <CheckCircle2 className="shrink-0 text-sena-green" size={18} /> : <TriangleAlert className="shrink-0 text-amber-500" size={18} />}
          {mensaje}
        </p>
      )}

      {resultado && (
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="text-base font-extrabold text-sena-navy">Resultado {resultado.dryRun ? "de la simulación" : "de la importación"}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold text-slate-500">Líneas</p><p className="text-lg font-black">{resultado.totalLineas}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold text-slate-500">Regionales nuevas</p><p className="text-lg font-black">{resultado.regionalesACrear.length}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold text-slate-500">Centros nuevos</p><p className="text-lg font-black">{resultado.centrosACrear.length}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold text-slate-500">Errores</p><p className="text-lg font-black">{resultado.errores.length}</p></div>
          </div>

          {resultado.errores.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead><tr className="border-b"><th className="p-2">Línea</th><th className="p-2">Regional</th><th className="p-2">Centro</th><th className="p-2">Motivo</th></tr></thead>
                <tbody>
                  {resultado.errores.map((e, i) => (
                    <tr key={`${e.linea}-${i}`} className="border-b border-slate-100">
                      <td className="p-2 font-bold">{e.linea}</td>
                      <td className="p-2">{e.regional || "—"}</td>
                      <td className="p-2">{e.centro || "—"}</td>
                      <td className="p-2 text-red-600">{e.motivo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <Link href="/admin/historial" className="text-xs font-bold text-sena-green hover:underline">Ver historial de cambios</Link>
    </div>
  );
}
