export type Routes = RouteHandler[];

export type RouteHandler = {
  method: KnownMethods | "*" | string;
  pattern: URLPattern;
  handler: SimpleFetch;
};

export type SimpleFetch = (
  request: Request,
  init: RequestInit & { match: URLPatternResult },
) => Response | Promise<Response>;

export type KnownMethods = "GET" | "POST" | "HEAD" | "PUT" | "DELETE" | "OPTIONS" | "PATCH";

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

export class RouteNotFoundError extends Error {
  constructor(request: Request) {
    super(`Route not found for ${request.method} ${request.url}`);
  }
}
