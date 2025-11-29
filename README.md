# mock-fetch

Fetch mocking library for Deno with URLPattern-based routing.

## Features

- URLPattern-based route matching
- Isolated sandbox mode or global fetch replacement
- Later registered routes take priority
- TypeScript-first with full type safety

## Installation

```ts
import { install, sandbox } from "jsr:@jeiea/mock-fetch";
```

## Usage

### Sandbox Mode

Create an isolated mock instance without affecting global fetch:

```ts
import { sandbox } from "@jeiea/mock-fetch";

const box = sandbox();

// Catch-all route (register first, lowest priority)
box.mock("* *", new Response("Not Found", { status: 404 }));

// Static response
box.mock("GET /users", new Response(JSON.stringify([{ id: 1 }])));

// Dynamic response with URL parameters
box.mock("GET /users/:id", (_req, { match }) => {
  const id = match.pathname.groups.id;
  return new Response(JSON.stringify({ id }));
});

const res = await box.fetch("https://api.example.com/users/42");
console.log(await res.json()); // { id: "42" }

// Clear all routes
box.reset();
```

### Global Fetch Replacement

Replace global fetch for integration testing:

```ts
import { install } from "@jeiea/mock-fetch";

Deno.test("fetch mocking", async () => {
  const { instance, restore } = install();
  instance.mock("GET /api/data", new Response(JSON.stringify({ ok: true })));

  const res = await fetch("https://example.com/api/data");
  console.log(await res.json()); // { ok: true }

  restore(); // Restore original fetch
});
```

## Route String Format

Routes are defined as `"METHOD pattern"`:

| Format               | Description         | Example                         |
| -------------------- | ------------------- | ------------------------------- |
| `METHOD /path`       | Match any host      | `"GET /users/:id"`              |
| `METHOD //host/path` | Match specific host | `"POST //api.example.com/data"` |
| `* *`                | Match all requests  | `"* *"`                         |

### URL Patterns

Uses [URLPattern](https://developer.mozilla.org/en-US/docs/Web/API/URLPattern) syntax:

- `/users/:id` - Named parameter
- `/files/*` - Wildcard
- `/items/:id(\\d+)` - Parameter with regex constraint
