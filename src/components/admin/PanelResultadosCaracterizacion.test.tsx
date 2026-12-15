import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import PanelResultadosCaracterizacion from "./PanelResultadosCaracterizacion";

describe("PanelResultadosCaracterizacion", () => {
  it("sin datos reales muestra Sin datos y no renderiza gráficos ni conclusiones inventadas", () => {
    render(<PanelResultadosCaracterizacion />);

    expect(screen.getAllByText("Sin datos").length).toBeGreaterThan(0);
    expect(screen.queryByText(/Condición Óptima/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/65\s*%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/100\s*%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/70\s*%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/40\s*%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Apto para Beneficios/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/transporte y bienestar/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Mar 2026|Set 2026|Mar 2027/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Esquema verificado por sanidad/i)).not.toBeInTheDocument();
  });
});
