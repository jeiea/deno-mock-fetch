import { type KnownMethods, route, type RouteHandler, type SimpleFetch } from "./router.ts";

/** Return type of {@link install} */
export type MockInstallation = {
  /** Fetch mock instance */
  instance: FetchMock;
  /** Restore original fetch */
  restore: () => void;
};

/** Fetch mock instance */
export type FetchMock = {
  /** Register a route */
  mock: (route: RouteString, handler: Response | SimpleFetch) => void;
  /** Remove all registered routes */
  reset: () => void;
  /** Mocked fetch function */
  fetch: typeof fetch;
};

/**
 * Route string format
 *
 * - `"METHOD pathname"` - Match any host (e.g., `"GET /users/:id"`)
 * - `"METHOD //host/pathname"` - Match specific host (e.g., `"POST //api.example.com/data"`)
 * - `"* *"` - Match all requests (catch-all)
 */
export type RouteString = `${KnownMethods | "*"} ${string}`;

const originalFetch = fetch;

/**
 * Mock global fetch and return a restore function
 *
 * @returns Mock instance and restore function
 *
 * @example
 * ```ts
 * import { install } from "@jeiea/mock-fetch";
 *
 * Deno.test("fetch mocking", async () => {
 *   const { instance, restore } = install();
 *   instance.mock("GET /api/data", new Response(JSON.stringify({ ok: true })));
 *
 *   const res = await fetch("https://example.com/api/data");
 *   console.log(await res.json()); // { ok: true }
 *
 *   restore(); // Restore original fetch
 * });
 * ```
 */
export function install(): MockInstallation {
  const instance = sandbox();
  globalThis.fetch = instance.fetch;

  return {
    instance,
    restore: () => {
      globalThis.fetch = originalFetch;
    },
  };
}

/**
 * Create an isolated fetch mock instance
 *
 * Works independently without affecting global fetch
 *
 * @returns Fetch mock instance
 *
 * @example
 * ```ts
 * import { sandbox } from "@jeiea/mock-fetch";
 *
 * const box = sandbox();
 *
 * // Catch-all route (register first for lowest priority)
 * box.mock("* *", new Response("Not Found", { status: 404 }));
 *
 * // Register static response with Response object
 * box.mock("GET /users", new Response(JSON.stringify([{ id: 1 }])));
 *
 * // Register dynamic response with handler function
 * box.mock("GET /users/:id", (_req, { match }) => {
 *   const id = match.pathname.groups.id;
 *   return new Response(JSON.stringify({ id }));
 * });
 *
 * const res = await box.fetch("https://api.example.com/users/42");
 * console.log(await res.json()); // { id: "42" }
 * ```
 */
export function sandbox(): FetchMock {
  const handlers: RouteHandler[] = [];

  const mock = (route: RouteString, handler: Response | SimpleFetch): void => {
    handlers.push(toRouteHandler(route, handler));
  };

  const adaptedFetch = (input: RequestInfo | URL, init?: RequestInit) => {
    return route(handlers, input instanceof Request ? input : new Request(input, init));
  };

  return { mock, reset: () => handlers.length = 0, fetch: adaptedFetch };
}

function toRouteHandler(route: RouteString, responseOrFetch: Response | SimpleFetch): RouteHandler {
  const [method, url] = route.split(" ");
  if (!method || !url) {
    throw new Error(`Invalid route string: ${route}`);
  }

  return {
    method,
    pattern: toURLPattern(url),
    handler: responseOrFetch instanceof Response ? () => responseOrFetch : responseOrFetch,
  };
}

function toURLPattern(url: string): URLPattern {
  const uri = new URL(url, "zxyzx:/");

  return new URLPattern({
    pathname: uri.pathname,
    ...(uri.protocol !== "zxyzx:" ? { protocol: uri.protocol } : {}),
    ...(uri.username ? { username: uri.username } : {}),
    ...(uri.password ? { password: uri.password } : {}),
    ...(uri.hostname ? { hostname: uri.hostname } : {}),
    ...(uri.port ? { port: uri.port } : {}),
    ...(uri.search ? { search: uri.search } : {}),
  });
}
