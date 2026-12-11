import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import FormularioConfirmacionEnvio from "./FormularioConfirmacionEnvio";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn(), replace: vi.fn() }) }));

describe("FormularioConfirmacionEnvio", () => {
  it("no precarga personas, centros, lugares ni radicados inventados", () => {
    render(<FormularioConfirmacionEnvio />);

    expect(screen.queryByText(/1061789456/)).not.toBeInTheDocument();
    expect(screen.queryByText(/valentinagomezmejia/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/María Elena Mejía/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Centro de Teleinformática/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/CTPI/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Popayán/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Cauca/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/RAD-SENA-2026-789412/)).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue(/Requiero apoyo con beneficio de transporte/i)).not.toBeInTheDocument();
    expect(screen.getAllByText("No registrado").length).toBeGreaterThan(0);
  });
});
