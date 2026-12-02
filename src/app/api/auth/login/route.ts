import { NextResponse } from "next/server";

const API_BASE_URL =
  process.env.API_URL_INTERNAL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api/v1";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const payload = await response.json().catch(() => null);
    const auth = payload?.data ?? payload;

    return NextResponse.json(auth, { status: response.status });
  } catch (error) {
    console.error("Error al reenviar login al backend NestJS:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          "No se pudo conectar con el servidor institucional. Intenta nuevamente.",
      },
      { status: 502 },
    );
  }
}
