export const config = { runtime: 'edge' };

import './_env_shim';
import { consumeLastCapturedError } from '../src/lib/error-capture';
import { renderErrorPage } from '../src/lib/error-page';

async function getServerEntry() {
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
