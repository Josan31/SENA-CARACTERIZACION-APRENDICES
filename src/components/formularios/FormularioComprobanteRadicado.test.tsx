import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import FormularioComprobanteRadicado from "./FormularioComprobanteRadicado";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn(), replace: vi.fn() }) }));

describe("FormularioComprobanteRadicado", () => {
  it("sin radicado real muestra Pendiente de radicado y no emite comprobante oficial", () => {
    render(<FormularioComprobanteRadicado />);

    expect(screen.getByText("Pendiente de radicado")).toBeInTheDocument();
    expect(screen.getByText(/No se emite comprobante oficial/i)).toBeInTheDocument();
    expect(screen.queryByText(/Comprobante Oficial de Radicación/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/RAD-SENA-2026-789412/)).not.toBeInTheDocument();
    expect(screen.queryByText(/1061789456/)).not.toBeInTheDocument();
    expect(screen.queryByText(/María/)).not.toBeInTheDocument();
  });

  it("con radicado real muestra los datos provistos; lo vacío dice No registrado", () => {
    render(
      <FormularioComprobanteRadicado
        radicado="RAD-SENA-2026-000001"
        nombreAprendiz="Aprendiz Real"
        documento="CC 1001"
        fechaRadicado="10 de diciembre de 2026"
      />,
    );

    expect(screen.getByText("RAD-SENA-2026-000001")).toBeInTheDocument();
    expect(screen.getByText(/Aprendiz Real/)).toBeInTheDocument();
    expect(screen.getByText("CC 1001")).toBeInTheDocument();
    expect(screen.getAllByText("No registrado").length).toBeGreaterThan(0);
    expect(screen.queryByText("RAD-SENA-2026-789412")).not.toBeInTheDocument();
  });
});
