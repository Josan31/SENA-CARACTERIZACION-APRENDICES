import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InlineEditSection } from "./InlineEditSection";

describe("InlineEditSection", () => {
  it("no muestra la etiqueta 'Editando…' ni variantes 'Editado'", async () => {
    const user = userEvent.setup();
    render(
      <InlineEditSection
        title="Información personal"
        fields={[{ name: "nombre", label: "Nombre completo", value: "Ana" }]}
        onSave={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    expect(screen.queryByText(/Editando/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Editado/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Editar" }));

    expect(screen.queryByText(/Editando/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Editado/i)).not.toBeInTheDocument();
  });

  it("al guardar muestra solo 'Cambios guardados' (desaparecible), no 'Cambios guardados correctamente'", async () => {
    const user = userEvent.setup();
    render(
      <InlineEditSection
        title="Información personal"
        fields={[{ name: "nombre", label: "Nombre completo", value: "Ana" }]}
        onSave={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Editar" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(screen.getByText("Cambios guardados")).toBeInTheDocument());
    expect(screen.queryByText("Cambios guardados correctamente.")).not.toBeInTheDocument();

    // Se puede cerrar a mano
    await user.click(screen.getByRole("button", { name: "Cerrar confirmación" }));
    expect(screen.queryByText("Cambios guardados")).not.toBeInTheDocument();
  });

  it("los errores de validación aparecen junto al campo", async () => {
    const user = userEvent.setup();
    render(
      <InlineEditSection
        title="Información personal"
        fields={[{ name: "nombre", label: "Nombre completo", value: "" }]}
        onSave={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Editar" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    const error = await screen.findByText("Escribe tu nombre completo.");
    expect(error).toBeInTheDocument();
    expect(screen.queryByText("Cambios guardados")).not.toBeInTheDocument();
  });

  it("un error del servidor sobre el documento repetido se muestra junto al campo", async () => {
    const user = userEvent.setup();
    render(
      <InlineEditSection
        title="Información personal"
        fields={[{ name: "numeroDocumento", label: "Número de documento", value: "123" }]}
        onSave={vi.fn().mockRejectedValue(new Error("Ya existe una persona registrada con este número de documento."))}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Editar" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Ya existe una persona registrada con este número de documento.")).toBeInTheDocument();
  });
});
