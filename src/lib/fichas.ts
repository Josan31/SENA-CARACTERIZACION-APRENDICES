import { apiClient } from "./api-client";

export interface Ficha {
  id: string;
  numeroFicha: string;
  programaId: string;
  jornadaId: string;
  modalidadId: string;
  nivelFormacionId: string;
  instructorResponsable: string | null;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
  programa: string | null;
  jornada: string | null;
  modalidad: string | null;
  nivelFormacion: string | null;
  totalAprendices: number;
}

export interface FichasPage {
  fichas: Ficha[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export interface FichaFormData {
  numeroFicha: string;
  programaId: string;
  jornadaId: string;
  modalidadId: string;
  nivelFormacionId: string;
  instructorResponsable: string;
}

export async function listFichas(params: {
  page?: number;
  limit?: number;
  search?: string;
  activo?: "todas" | "true" | "false";
}): Promise<FichasPage> {
  const query = new URLSearchParams();
  query.append("page", String(params.page ?? 1));
  query.append("limit", String(params.limit ?? 10));
  if (params.search?.trim()) query.append("search", params.search.trim());
  query.append("activo", params.activo ?? "todas");
  return apiClient.get<FichasPage>(`/fichas?${query.toString()}`);
}

export async function listFichasActivas(): Promise<Ficha[]> {
  return apiClient.get<Ficha[]>("/fichas/activas");
}

export async function getFicha(id: string): Promise<Ficha> {
  return apiClient.get<Ficha>(`/fichas/${id}`);
}

export async function createFicha(data: FichaFormData): Promise<Ficha> {
  return apiClient.post<Ficha>("/fichas", data);
}

export async function updateFicha(id: string, data: Partial<FichaFormData>): Promise<Ficha> {
  return apiClient.put<Ficha>(`/fichas/${id}`, data);
}

export async function desactivarFicha(id: string): Promise<Ficha> {
  return apiClient.patch<Ficha>(`/fichas/${id}/desactivar`);
}

export async function activarFicha(id: string): Promise<Ficha> {
  return apiClient.patch<Ficha>(`/fichas/${id}/activar`);
}
