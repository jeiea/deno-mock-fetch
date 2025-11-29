import { assertEquals } from "@std/assert/equals";
import { assertRejects } from "@std/assert/rejects";
import { route, RouteNotFoundError, type Routes } from "./router.ts";

Deno.test("route should throw if no route is matched", async () => {
  const routes: Routes = [];

  await assertRejects(
    () => route(routes, new Request("https://example.com/123")),
    RouteNotFoundError,
  );
});

Deno.test("route should return matched GET response", async () => {
  const routes: Routes = [
    {
      method: "GET",
      pattern: new URLPattern("*://*/:id"),
      handler: () => new Response("", { status: 200 }),
    },
  ];

  const response = await route(routes, new Request("https://example.com/123"));

  assertEquals(response.status, 200);
});

Deno.test("route should return matched POST response", async () => {
  const routes: Routes = [
    {
      method: "POST",
      pattern: new URLPattern("*://*/:id"),
      handler: () => new Response("", { status: 201 }),
    },
  ];

  const response = await route(routes, new Request("https://example.com/123", { method: "POST" }));

  assertEquals(response.status, 201);
});

Deno.test("route should skip if pathname does not match", async () => {
  const routes: Routes = [
    {
      method: "GET",
      pattern: new URLPattern("*://*/:id/foo"),
      handler: () => new Response("", { status: 200 }),
    },
  ];

  await assertRejects(
    () => route(routes, new Request("https://example.com/123")),
    RouteNotFoundError,
  );
});

Deno.test("route should skip if method does not match", async () => {
  const routes: Routes = [
    {
      method: "POST",
      pattern: new URLPattern("*://*/:id"),
      handler: () => new Response("", { status: 201 }),
    },
  ];

  await assertRejects(
    () => route(routes, new Request("https://example.com/123", { method: "GET" })),
    RouteNotFoundError,
  );
});

Deno.test("route should skip if host does not match", async () => {
  const routes: Routes = [
    {
      method: "GET",
      pattern: new URLPattern("*://target.com/:id"),
      handler: () => new Response("", { status: 200 }),
    },
  ];

  await assertRejects(
    () => route(routes, new Request("https://example.com/123")),
    RouteNotFoundError,
  );
});

Deno.test("route should match wildcard method", async () => {
  const routes: Routes = [
    {
      method: "*",
      pattern: new URLPattern("*://*/:id"),
      handler: () => new Response("", { status: 200 }),
    },
  ];

  const getResponse = await route(routes, new Request("https://example.com/123"));
  const postResponse = await route(
    routes,
    new Request("https://example.com/123", { method: "POST" }),
  );

  assertEquals(getResponse.status, 200);
  assertEquals(postResponse.status, 200);
});

Deno.test("route should prefer later route when multiple match", async () => {
  const routes: Routes = [
    {
      method: "GET",
      pattern: new URLPattern("*://*/:id"),
      handler: () => new Response("first", { status: 200 }),
    },
    {
      method: "GET",
      pattern: new URLPattern("*://*/:id"),
      handler: () => new Response("second", { status: 201 }),
    },
  ];

  const response = await route(routes, new Request("https://example.com/123"));

  assertEquals(response.status, 201);
  assertEquals(await response.text(), "second");
});

Deno.test("route should pass match result to handler", async () => {
  const routes: Routes = [
    {
      method: "GET",
      pattern: new URLPattern("*://*/:id"),
      handler: (_req, init) => new Response(init.match.pathname.groups.id, { status: 200 }),
    },
  ];

  const response = await route(routes, new Request("https://example.com/123"));

  assertEquals(await response.text(), "123");
});
