/**
 * Every page the docs site has, read from the two files that define them: the
 * router's paths and the registry's component ids. A gate that walks "every
 * page" walks this list, so a page added tomorrow is walked tomorrow.
 */
import { readFileSync } from 'node:fs';

export function showcaseRoutes() {
  const registry = readFileSync('projects/showcase/src/app/docs/registry.ts', 'utf8');
  const routes = readFileSync('projects/showcase/src/app/app.routes.ts', 'utf8');
  return [
    '/',
    ...[...routes.matchAll(/path: '([^':*]+)'/g)]
      .map((m) => `/${m[1]}`)
      // A redirect to its first screen, not a page of its own.
      .filter((p) => p !== '/scenarios'),
    ...[...registry.matchAll(/^ {8}id: '([a-z0-9-]+)',$/gm)].map((m) => `/components/${m[1]}`),
  ];
}
