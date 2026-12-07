// Só no computador (npm run dev / npm run preview): responde /api/<nome> com as mesmas funções da Vercel em api/,
// para testar entrar, senha, suporte e avisos sem publicar. Em produção quem responde é a Vercel; isto não vai no build.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const NOME = /^\/api\/([a-z0-9-]+)\/?(?:\?.*)?$/;

async function lerCorpo(req) {
  const partes = [];
  for await (const p of req) partes.push(p);
  return Buffer.concat(partes);
}

function middleware(raiz, carregar) {
  return async (req, res, seguir) => {
    const m = NOME.exec(req.url || '');
    if (!m) return seguir();
    const arq = join(raiz, 'api', `${m[1]}.mjs`);
    if (!existsSync(arq)) return seguir();
    try {
      const mod = await carregar(arq);
      const fn = mod[req.method];
      if (typeof fn !== 'function') { res.statusCode = 405; return res.end(); }
      const corpo = ['GET', 'HEAD'].includes(req.method) ? undefined : await lerCorpo(req);
      const url = `http://${req.headers.host || 'localhost'}${req.url}`;
      const cab = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (v != null && !k.startsWith(':')) cab.set(k, Array.isArray(v) ? v.join(', ') : v);
      const r = await fn(new Request(url, { method: req.method, headers: cab, body: corpo?.length ? corpo : undefined }));
      res.statusCode = r.status;
      r.headers.forEach((v, k) => res.setHeader(k, v));
      res.end(Buffer.from(await r.arrayBuffer()));
    } catch (e) {
      console.error('[api local]', m[1], e?.message || e);
      res.statusCode = 500; res.setHeader('content-type', 'application/json'); res.end('{"erro":"local"}');
    }
  };
}

export function apiLocal(env) {
  return {
    name: 'sce-api-local',
    configureServer(server) {
      // As funções leem process.env (como na Vercel). Só o lado do servidor vê; o navegador recebe apenas o que está em define.
      for (const [k, v] of Object.entries(env)) if (!(k in process.env)) process.env[k] = v;
      server.middlewares.use(middleware(server.config.root, (arq) => server.ssrLoadModule(arq)));
    },
    configurePreviewServer(server) {
      for (const [k, v] of Object.entries(env)) if (!(k in process.env)) process.env[k] = v;
      server.middlewares.use(middleware(server.config.root, (arq) => import(pathToFileURL(arq).href)));
    },
  };
}
