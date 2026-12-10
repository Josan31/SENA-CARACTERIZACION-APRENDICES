import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const get = vi.fn();

vi.mock("@/lib/api-client", () => ({ apiClient: { get: (...args: unknown[]) => get(...args) } }));
vi.mock("@/hooks/useCurrentUser", () => ({ useCurrentUser: () => ({ nombre: "Admin", rol: "admin", correo: "a@sena.edu.co" }) }));
vi.mock("@/components/admin/AdminBanner", () => ({ AdminBanner: () => <div /> }));
vi.mock("@/components/admin/QuickActionCard", () => ({ QuickActionCard: () => <div /> }));
vi.mock("@/components/auth/LogoutButton", () => ({ LogoutButton: () => <div /> }));
vi.mock("@/components/admin/MetricCard", () => ({
  MetricCard: ({ label, value }: { label: string; value: number | string }) => (
    <div data-testid="metric">
      <span>{label}</span>
      <span>{String(value)}</span>
    </div>
  ),
}));

import AdminHomePage from "./page";

const stats = {
  aprendicesActivos: 7,
  fichasActivas: 3,
  usuariosActivos: 1,
  caracterizacionesCompletas: 4,
  caracterizacionesEnCurso: 2,
  caracterizacionesPendienteActualizar: 0,
  aprendicesSinIniciar: 1,
  aprendicesConCaracterizacionCompleta: 4,
  aprendicesConCaracterizacionEnCurso: 2,
  aprendicesConCaracterizacionPendienteActualizar: 0,
  generadoEn: "2026-12-03T00:00:00.000Z",
  cacheTtlSegundos: 45,
};

describe("AdminHomePage métricas reales", () => {
  beforeEach(() => {
    get.mockReset();
  });

  it("muestra estado de carga y luego números reales (no hardcodeados)", async () => {
    get.mockResolvedValue(stats);
    render(<AdminHomePage />);

    expect(screen.getByText(/Cargando información/i)).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("Aprendices activos")).toBeInTheDocument());
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("Fichas activas")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Caracterizaciones completas")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.queryByText("250")).not.toBeInTheDocument();
    expect(screen.queryByText(/han respondido 0\/3/i)).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/admin/estadisticas");
  });

  it("muestra error 'No se pudo cargar. Reintentar' y permite reintentar", async () => {
    get.mockRejectedValueOnce(new Error("fallo")).mockResolvedValueOnce(stats);
    render(<AdminHomePage />);

    await waitFor(() => expect(screen.getByText("No se pudo cargar. Reintentar")).toBeInTheDocument());
    expect(screen.queryByText("250")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Reintentar/i }));
    await waitFor(() => expect(screen.getByText("Aprendices activos")).toBeInTheDocument());
    expect(get).toHaveBeenCalledTimes(2);
  });
});
