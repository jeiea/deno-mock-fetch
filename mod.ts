/**
 * @module
 *
 * Fetch mocking library for Deno with URLPattern-based routing.
 *
 * @example Basic usage with sandbox
 * ```ts
 * import { sandbox } from "@jeiea/mock-fetch";
 *
 * const box = sandbox();
 * box.mock("GET /users/:id", (_req, { match }) => {
 *   return new Response(JSON.stringify({ id: match.pathname.groups.id }));
 * });
 *
 * const res = await box.fetch("https://api.example.com/users/42");
 * console.log(await res.json()); // { id: "42" }
 * ```
 *
 * @example Global fetch replacement
 * ```ts
 * import { install } from "@jeiea/mock-fetch";
 *
 * const { instance, restore } = install();
 * instance.mock("GET /api/*", new Response("mocked"));
 *
 * const res = await fetch("https://any.host/api/data");
 * console.log(await res.text()); // "mocked"
 *
 * restore(); // Restore original fetch
 * ```
 */
export * from "./src/sandbox.ts";
export { route, RouteNotFoundError } from "./src/router.ts";
export type { KnownMethods, RouteHandler, Routes, SimpleFetch } from "./src/router.ts";
