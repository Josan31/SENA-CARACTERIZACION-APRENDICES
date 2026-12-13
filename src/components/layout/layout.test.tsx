import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageContainer } from "./PageContainer";
import { PageHeader } from "./PageHeader";
import { ResponsiveGrid } from "./ResponsiveGrid";
import { ResponsiveTable } from "./ResponsiveTable";

describe("Layout responsive primitives", () => {
  it("renderiza PageContainer con clases responsive y maxWidth por defecto", () => {
    const { container } = render(
      <PageContainer data-testid="page-container">Contenido</PageContainer>
    );
    const el = container.firstChild as HTMLElement;
    expect(el.className).toContain("max-w-7xl");
    expect(el.className).toContain("px-4");
    expect(el.className).toContain("sm:px-6");
    expect(el.className).toContain("lg:px-8");
  });

  it("renderiza PageHeader con título, descripción y acciones", () => {
    render(
      <PageHeader
        eyebrow="Módulo"
        title="Gestión de Aprendices"
        description="Descripción del módulo"
        actions={<button type="button">Crear</button>}
      />
    );
    expect(screen.getByText("Módulo")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Gestión de Aprendices" })).toBeInTheDocument();
    expect(screen.getByText("Descripción del módulo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Crear" })).toBeInTheDocument();
  });

  it("aplica el preset de columnas en ResponsiveGrid", () => {
    const { container } = render(
      <ResponsiveGrid variant="metrics">
        <div>Card 1</div>
      </ResponsiveGrid>
    );
    const grid = container.firstChild as HTMLElement;
    expect(grid.className).toContain("grid-cols-1");
    expect(grid.className).toContain("sm:grid-cols-2");
    expect(grid.className).toContain("xl:grid-cols-4");
  });

  it("envuelve tablas en un contenedor con overflow-x-auto en ResponsiveTable", () => {
    const { container } = render(
      <ResponsiveTable mobileHint="Desliza para ver más">
        <table>
          <tbody>
            <tr>
              <td>Dato</td>
            </tr>
          </tbody>
        </table>
      </ResponsiveTable>
    );
    expect(screen.getByText("Desliza para ver más")).toBeInTheDocument();
    expect(container.innerHTML).toContain("overflow-x-auto");
  });
});
