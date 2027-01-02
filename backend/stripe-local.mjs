import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { pathToFileURL } from 'node:url';
import { gateway, check } from './services/stripe.mjs';
import { payments, supabaseReader } from './services/testPayments.mjs';

export function server(pay, authenticate) {
  return createServer(async (req, res) => {
    const reply = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    };
    try {
      const origin = req.headers.origin;
      const action = req.url.match(/^\/api\/stripe\/(checkout|history|simulate|sync|webhook)$/)?.[1];
      check(action && req.headers.host === '127.0.0.1:5230', 404);
      const admin = origin === 'http://127.0.0.1:5212';
      if (action !== 'webhook') {
        check(admin || origin === 'http://127.0.0.1:5211', 403);
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Methods', 'POST');
        res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
        if (req.method === 'OPTIONS') return reply(204);
      }
      check(req.method === 'POST', 405);
      check(req.headers['content-type']?.split(';')[0] === 'application/json', 415);
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        check(size <= (action === 'webhook' ? 262144 : 2048), 413);
        chunks.push(chunk);
      }
      const raw = Buffer.concat(chunks);
      if (action === 'webhook') return reply(200, pay.webhook(raw, req.headers['stripe-signature']));
      const input = JSON.parse(raw.toString());
      check(input && typeof input === 'object');
      const user = await authenticate(req.headers.authorization, admin);
      reply(200, await pay.handle(user, action, input, origin));
    } catch (error) {
      const code = error.status || (error instanceof SyntaxError ? 400 : 503);
      reply(code, { message: error.status ? error.message : 'Test payments unavailable. Please retry.' });
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const env = parseEnv(readFileSync(new URL('../frontend/.env.local', import.meta.url), 'utf8'));
  const stripe = gateway(process.env);
  const dir = new URL('./.local/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  const file = new URL(new URL(env.VITE_SUPABASE_URL).hostname + '-' + stripe.mode + '.sqlite', dir);
  const pay = payments(file, stripe);
  server(pay, supabaseReader(env)).listen(5230, '127.0.0.1', () => console.log('Local payments: ' + stripe.mode));
}
