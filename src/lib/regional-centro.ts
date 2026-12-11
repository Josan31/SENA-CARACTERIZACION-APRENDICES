import { apiClient } from "./api-client";

export interface RegionalOpcion {
  id: string;
  nombre: string;
}

export interface CentroOpcion {
  id: string;
  nombre: string;
  regionalId: string;
}

export async function listarRegionales(): Promise<RegionalOpcion[]> {
  return (await apiClient.get<RegionalOpcion[]>("/regional-centro/regionales")) ?? [];
}

export async function listarCentros(regionalId?: string): Promise<CentroOpcion[]> {
  const query = regionalId ? `?regionalId=${encodeURIComponent(regionalId)}` : "";
  return (await apiClient.get<CentroOpcion[]>(`/regional-centro/centros${query}`)) ?? [];
}
