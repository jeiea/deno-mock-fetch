import { type KnownMethods, route, type RouteHandler, type SimpleFetch } from "./router.ts";

type MockInstallation = {
  instance: FetchMock;
  restore: () => void;
};

type FetchMock = {
  mock: (route: RouteString, handler: Response | SimpleFetch) => void;
  reset: () => void;
  fetch: typeof fetch;
};

type RouteString = `${KnownMethods | "*"} ${string}`;

const originalFetch = fetch;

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
