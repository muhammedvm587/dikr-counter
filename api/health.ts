import type { IncomingMessage, ServerResponse } from 'node:http';

export interface ServerlessResponse extends ServerResponse {
  status?: (code: number) => ServerlessResponse;
  json?: (body: unknown) => void;
}

export default function handler(_req: IncomingMessage, res: ServerlessResponse) {
  if (typeof res.json === 'function') {
    res.json({ ok: true });
    return;
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ ok: true }));
}
