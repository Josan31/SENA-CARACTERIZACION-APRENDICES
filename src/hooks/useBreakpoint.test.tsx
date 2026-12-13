import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useBreakpoint, useIsMobile, useIsTabletOrBelow } from "./useBreakpoint";

function mockMatchMedia(matchingQueries: string[]) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: matchingQueries.includes(query),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("useBreakpoint hooks", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("detecta móvil cuando no coincide con min-width 768px", () => {
    mockMatchMedia([]);
    const { result: mobileResult } = renderHook(() => useIsMobile());
    const { result: tabletResult } = renderHook(() => useIsTabletOrBelow());
    const { result: bpResult } = renderHook(() => useBreakpoint());

    expect(mobileResult.current).toBe(true);
    expect(tabletResult.current).toBe(true);
    expect(bpResult.current).toBe("base");
  });

  it("detecta escritorio lg cuando coincide hasta 1024px", () => {
    mockMatchMedia([
      "(min-width: 640px)",
      "(min-width: 768px)",
      "(min-width: 1024px)",
    ]);
    const { result: mobileResult } = renderHook(() => useIsMobile());
    const { result: tabletResult } = renderHook(() => useIsTabletOrBelow());
    const { result: bpResult } = renderHook(() => useBreakpoint());

    expect(mobileResult.current).toBe(false);
    expect(tabletResult.current).toBe(false);
    expect(bpResult.current).toBe("lg");
  });
});
