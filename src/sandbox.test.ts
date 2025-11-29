import { assertEquals, assertRejects, assertThrows } from "@std/assert";
import { RouteNotFoundError } from "./router.ts";
import { install, sandbox } from "./sandbox.ts";

Deno.test("sandbox - GET method", async () => {
  const box = sandbox();
  box.mock("GET /:id", new Response("Hello, world!", { status: 200 }));

  const response = await box.fetch("https://example.com/123");

  assertEquals(response.status, 200);
  assertEquals(await response.text(), "Hello, world!");
});

Deno.test("sandbox - POST method", async () => {
  const box = sandbox();
  box.mock("POST /users", new Response("created", { status: 201 }));

  const response = await box.fetch("https://example.com/users", { method: "POST" });

  assertEquals(response.status, 201);
  assertEquals(await response.text(), "created");
});

Deno.test("sandbox - catch all route", async () => {
  const box = sandbox();
  box.mock("* *", () => new Response("unknown route"));
  box.mock("GET /some", () => new Response("something"));

  const any = await box.fetch("https://example.com/a/n/y?thing");
  const something = await box.fetch("https://example.com/some");

  assertEquals(await any.text(), "unknown route");
  assertEquals(await something.text(), "something");
});

Deno.test("sandbox - should throw if method does not match", async () => {
  const box = sandbox();
  box.mock("GET /:id", () => new Response("get"));

  await assertRejects(
    () => box.fetch("https://example.com/123", { method: "POST" }),
    RouteNotFoundError,
  );
});

Deno.test("sandbox - should throw if host does not match", async () => {
  const box = sandbox();
  box.mock("GET //target.com/:id", () => new Response("get"));

  await assertRejects(
    () => box.fetch("https://example.com/123"),
    RouteNotFoundError,
  );
});

Deno.test("sandbox - handler function", async () => {
  const box = sandbox();
  box.mock("GET /echo/:msg", (_req, { match }) => {
    const msg = match.pathname.groups.msg;
    return new Response(`echo: ${msg}`);
  });

  const response = await box.fetch("https://example.com/echo/hello");

  assertEquals(await response.text(), "echo: hello");
});

Deno.test("sandbox - later registered route takes priority", async () => {
  const box = sandbox();
  box.mock("GET //*/test", new Response("first"));
  box.mock("GET //*/test", new Response("second"));

  const response = await box.fetch("https://example.com/test");

  assertEquals(await response.text(), "second");
});

Deno.test("sandbox - no routes after reset", async () => {
  const box = sandbox();
  box.mock("GET //*/test", new Response("ok"));
  box.reset();

  await assertRejects(
    () => box.fetch("https://example.com/test"),
    RouteNotFoundError,
  );
});

Deno.test("sandbox - throws error when no route matches", async () => {
  const box = sandbox();

  await assertRejects(
    () => box.fetch("https://example.com/notfound"),
    RouteNotFoundError,
  );
});

Deno.test("sandbox - invalid route string", () => {
  const box = sandbox();

  assertThrows(
    () => box.mock("INVALID" as `GET ${string}`, new Response("ok")),
    Error,
    "Invalid route string",
  );
});

Deno.test("install - replaces and restores fetch", async () => {
  const originalFetch = globalThis.fetch;
  const { instance, restore } = install();

  instance.mock("GET /test", new Response("mocked"));
  const response = await fetch("https://example.com/test");

  assertEquals(await response.text(), "mocked");
  assertEquals(globalThis.fetch, instance.fetch);

  restore();
  assertEquals(globalThis.fetch, originalFetch);
});
