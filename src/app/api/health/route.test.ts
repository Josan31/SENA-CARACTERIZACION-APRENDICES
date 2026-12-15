import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

describe("GET /api/health", () => {
  it("responde 200 sin cookies y no redirige al login", async () => {
    const request = new NextRequest("http://localhost:3001/api/health");

    expect(request.headers.get("cookie")).toBeNull();

    const response = GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("location")).not.toBe("/login");
    expect(await response.text()).toBe('{"ok":true}');
  });
});
