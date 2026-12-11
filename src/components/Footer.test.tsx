import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Footer } from "./Footer";
import { SENA_CONTACTO } from "@/config/sena-contacto";

describe("Footer institucional SENA", () => {
  it("muestra los datos oficiales desde la configuración, sin WhatsApp", () => {
    render(<Footer />);

    expect(screen.getByText("Servicio Nacional de Aprendizaje – SENA")).toBeInTheDocument();

    // Línea gratuita nacional con enlace tel:
    const gratuita = screen.getByRole("link", { name: SENA_CONTACTO.lineaGratuitaNacional.numero });
    expect(gratuita).toHaveAttribute("href", SENA_CONTACTO.lineaGratuitaNacional.telefonoHref);
    expect(gratuita.getAttribute("href")?.startsWith("tel:")).toBe(true);

    // Bogotá con enlace tel:
    const bogota = screen.getByRole("link", { name: SENA_CONTACTO.bogota.numero });
    expect(bogota).toHaveAttribute("href", SENA_CONTACTO.bogota.telefonoHref);
    expect(bogota.getAttribute("href")?.startsWith("tel:")).toBe(true);

    // Correo con mailto:
    const correo = screen.getByRole("link", { name: "servicioalciudadano@sena.edu.co" });
    expect(correo).toHaveAttribute("href", "mailto:servicioalciudadano@sena.edu.co");

    // Sitio web externo con rel noopener noreferrer
    const sitio = screen.getByRole("link", { name: "www.sena.edu.co" });
    expect(sitio).toHaveAttribute("href", "https://www.sena.edu.co");
    expect(sitio).toHaveAttribute("target", "_blank");
    expect(sitio).toHaveAttribute("rel", "noopener noreferrer");

    expect(screen.getByText(/Calle 57 No. 8-69, Bogotá D.C./)).toBeInTheDocument();

    // © año actual, SENA
    const anio = new Date().getFullYear();
    expect(screen.getByText(`© ${anio} SENA`)).toBeInTheDocument();

    // Sin WhatsApp
    expect(screen.queryByText(/whatsapp/i)).not.toBeInTheDocument();

    // Política de tratamiento de datos personales: sin URL configurada no se muestra
    if (SENA_CONTACTO.politicaDatosPersonales.url.trim() === "") {
      expect(screen.queryByText(SENA_CONTACTO.politicaDatosPersonales.etiqueta)).not.toBeInTheDocument();
    }
  });
});
