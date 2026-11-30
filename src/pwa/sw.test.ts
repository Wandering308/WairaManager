import { beforeAll, describe, expect, it } from "vitest";

type Route = "cache-first" | "navigate" | "bypass";
let routeFor: (request: { url: string; method: string; mode: string }, origin: string) => Route;

beforeAll(async () => {
  // Load the real service worker with a minimal fake global scope
  const listeners: Record<string, unknown> = {};
  Object.assign(globalThis, {
    self: { addEventListener: (type: string, fn: unknown) => (listeners[type] = fn), location: { origin: "https://wm.test" } },
  });
  // A classic script, not a module: load it by URL so TypeScript doesn't type-check it as an import
  await import(/* @vite-ignore */ new URL("../../public/sw.js", import.meta.url).href);
  routeFor = (globalThis as unknown as { self: { __routeFor: typeof routeFor } }).self.__routeFor;
});

const req = (path: string, init: { method?: string; mode?: string; origin?: string } = {}) => ({
  url: `${init.origin ?? "https://wm.test"}${path}`,
  method: init.method ?? "GET",
  mode: init.mode ?? "no-cors",
});

describe("service worker routing", () => {
  it("caches build assets and icons (they are immutable / public)", () => {
    expect(routeFor(req("/_next/static/chunks/app.js"), "https://wm.test")).toBe("cache-first");
    expect(routeFor(req("/icons/icon-192.png"), "https://wm.test")).toBe("cache-first");
  });

  it("never caches pages: they go to the network with an offline fallback", () => {
    expect(routeFor(req("/projects/RES", { mode: "navigate" }), "https://wm.test")).toBe("navigate");
  });

  it("never touches private data, mutations or other origins", () => {
    expect(routeFor(req("/api/attachments/abc"), "https://wm.test")).toBe("bypass");
    expect(routeFor(req("/items/3", { method: "POST" }), "https://wm.test")).toBe("bypass");
    expect(routeFor(req("/_next/static/x.js", { origin: "https://evil.test" }), "https://wm.test")).toBe("bypass");
    // React Server Component payloads carry user data
    expect(routeFor(req("/projects/RES?_rsc=abc"), "https://wm.test")).toBe("bypass");
  });
});
