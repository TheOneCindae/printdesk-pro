export const config = { runtime: 'edge' };

import './_env_shim';
import { consumeLastCapturedError } from '../src/lib/error-capture';
import { renderErrorPage } from '../src/lib/error-page';

async function getServerEntry() {
  // Prefer the compiled server bundle (produced by the Vite Cloudflare build)
  // which lives at `dist/server/server.js`. This bundle contains only runtime
  // compatible code and avoids importing development-only or Node-specific
  // modules that Edge runtimes (Vercel) reject.
  try {
    // Try a list of likely compiled server bundle filenames produced by Vite.
    const candidates = ['server.js', 'index.js', 'index.mjs', 'server.mjs'];
    for (const name of candidates) {
      try {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore - dynamic import of built bundle
        const built = await import(`../dist/server/${name}`);
        if (built) {
          return (built as any).default ?? (built as any);
        }
      } catch (err) {
        // ignore and try next candidate
      }
    }
    console.warn('No compiled server bundle found in dist/server; falling back to package import');
  } catch (err) {
    console.warn('Error while checking compiled bundles, falling back to package import:', err);
  }

  // Fallback: attempt to import the package entry. This may pull in unsupported
  // modules for Edge runtimes; prefer the compiled bundle above.
  const m = await import('@tanstack/react-start/server-entry');
  return (m as any).default ?? m;
}

function brandedErrorResponse(): Response {
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
}

export default async function handler(request: Request) {
  try {
    const entry = await getServerEntry();
    // Some server entries expect (request, env, ctx) signature — pass undefined for env/ctx.
    const response = await entry.fetch(request, undefined, undefined);
    return response;
  } catch (error) {
    console.error(error ?? 'unknown error');
    // If a framework swallowed the original error, surface the last captured one.
    console.error(consumeLastCapturedError());
    return brandedErrorResponse();
  }
}
