import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import GraficosVectorialesAccesibles from "./GraficosVectorialesAccesibles";

describe("GraficosVectorialesAccesibles", () => {
  it("sin datos reales no renderiza gráficos inventados", () => {
    render(<GraficosVectorialesAccesibles />);
    expect(screen.getByText("Sin datos")).toBeInTheDocument();
    expect(screen.queryByText(/Régimen Contributivo/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/68\s*%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Estrato 1 \(Bajo - Bajo\)/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Esquema Completo \(3\+ dosis\)/i)).not.toBeInTheDocument();
  });
});
