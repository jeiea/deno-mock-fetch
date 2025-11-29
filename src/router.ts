/** Array of route handlers */
export type Routes = RouteHandler[];

/** Single route definition */
export type RouteHandler = {
  /** HTTP method. `"*"` matches all methods */
  method: KnownMethods | "*" | string;
  /** URL matching pattern */
  pattern: URLPattern;
  /** Request handler function */
  handler: SimpleFetch;
};

/**
 * Function type that processes a request and returns a response
 *
 * @param request - Incoming HTTP request
 * @param init - Additional info including URL pattern match result
 * @returns Sync or async Response
 */
export type SimpleFetch = (
  request: Request,
  init: RequestInit & { match: URLPatternResult },
) => Response | Promise<Response>;

/** Standard HTTP methods */
export type KnownMethods = "GET" | "POST" | "HEAD" | "PUT" | "DELETE" | "OPTIONS" | "PATCH";

/**
 * Execute the handler of the first matching route
 *
 * Later registered routes take priority
 *
 * @param routes - List of routes to search
 * @param request - HTTP request to match
 * @returns Response from the matched handler
 * @throws {@link RouteNotFoundError} When no route matches
 *
 * @example
 * ```ts
 * import { route, type Routes } from "@jeiea/mock-fetch";
 *
 * const routes: Routes = [{
 *   method: "GET",
 *   pattern: new URLPattern({ pathname: "/users/:id" }),
 *   handler: (_req, { match }) => new Response(match.pathname.groups.id),
 * }];
 *
 * const response = await route(routes, new Request("https://api.example.com/users/42"));
 * console.log(await response.text()); // "42"
 * ```
 */
export async function route(routes: Routes, request: Request): Promise<Response> {
  for (const route of routes.toReversed()) {
    const match = route.pattern.exec(request.url);
    const methodMatches = route.method === "*" || route.method === request.method;
    if (match && methodMatches) {
      return await route.handler(request, { match });
    }
  }

  throw new RouteNotFoundError(request);
}

/** Error thrown when no route matches the request */
export class RouteNotFoundError extends Error {
  /** HTTP method of the unmatched request */
  readonly method: string;
  /** URL of the unmatched request */
  readonly url: string;

  constructor(request: Request) {
    super(`Route not found for ${request.method} ${request.url}`);
    this.method = request.method;
    this.url = request.url;
  }
}
