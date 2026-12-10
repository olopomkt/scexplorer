// Sobe os guias trilíngues (D:\INFOPRODUTOS\SC Explorer\PRODUTOS\<id>\<id>.html, um arquivo com es/pt/en) para o bucket
// PRIVADO `produtos` do Supabase, substituindo a versão anterior, e confere byte a byte o que ficou lá.
// Uso: node --env-file=.env scripts/subir-guias.mjs                 → sobe os 8 e lista o bucket
//      node --env-file=.env scripts/subir-guias.mjs --apagar-antigos → também apaga os 24 do formato antigo
//                                                                      (<id>/<id>-<es|pt|en>.html), depois de conferir os 8 novos
// Nunca imprime chave. Quem lê o bucket: app (/api/produto) e o fluxo n8n "SC Explorer · Stripe" (entrega por e-mail).
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { GUIAS } from '../api/produto.mjs';

const PRODUTOS = 'D:/INFOPRODUTOS/SC Explorer/PRODUTOS';
const E = process.env;
const base = (E.SUPABASE_URL || '').trim().replace(/\/$/, ''), chave = (E.SUPABASE_SECRET_KEY || '').trim();
if (!base || !chave) { console.error('SUPABASE_URL/SUPABASE_SECRET_KEY vazias (rode com --env-file=.env).'); process.exit(1); }
const H = { apikey: chave, authorization: `Bearer ${chave}` };
const api = (caminho, op = {}) => fetch(`${base}/storage/v1${caminho}`, { signal: AbortSignal.timeout(30000), ...op, headers: { ...H, ...(op.headers || {}) } });

async function listar() {
  const todos = [];
  for (const id of GUIAS) {
    const r = await api('/object/list/produtos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prefix: `${id}/`, limit: 100 }) });
    if (!r.ok) throw new Error(`listar ${id}: ${r.status}`);
    for (const o of await r.json()) if (o.id) todos.push({ caminho: `${id}/${o.name}`, bytes: o.metadata?.size ?? null });
  }
  return todos;
}

let falhas = 0;
for (const id of GUIAS) {
  const arq = join(PRODUTOS, id, `${id}.html`);
  if (!existsSync(arq)) { console.error(`FALTA ${arq}`); falhas++; continue; }
  const corpo = await readFile(arq);
  const r = await api(`/object/produtos/${id}/${id}.html`, { method: 'POST', body: corpo, headers: { 'content-type': 'text/html', 'x-upsert': 'true', 'cache-control': 'no-cache' } });
  if (!r.ok) { console.error(`FALHOU ${id}: ${r.status} ${(await r.text()).slice(0, 120)}`); falhas++; continue; }
  const volta = Buffer.from(await (await api(`/object/produtos/${id}/${id}.html`)).arrayBuffer());
  const igual = volta.equals(corpo);
  if (!igual) falhas++;
  console.log(`${igual ? 'ok ' : 'ERRO'} ${id}/${id}.html  ${Math.round(corpo.length / 1024)} KB${igual ? ' (conferido byte a byte)' : ' (o que voltou do bucket é diferente)'}`);
}
if (falhas) { console.error(`\n${falhas} falha(s): nada apagado.`); process.exit(1); }

if (process.argv.includes('--apagar-antigos')) {
  const antigos = (await listar()).map((o) => o.caminho).filter((c) => /^([a-z-]+)\/\1-(es|pt|en)\.html$/.test(c));
  if (antigos.length) {
    const r = await api('/object/produtos', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prefixes: antigos }) });
    if (!r.ok) { console.error(`apagar antigos: ${r.status} ${(await r.text()).slice(0, 160)}`); process.exit(1); }
    console.log(`\napagados ${antigos.length} arquivos do formato antigo`);
  } else console.log('\nnenhum arquivo do formato antigo no bucket');
}
const fim = await listar();
console.log(`\nbucket produtos: ${fim.length} arquivo(s)\n${fim.map((o) => `  ${o.caminho}${o.bytes ? ` · ${Math.round(o.bytes / 1024)} KB` : ''}`).join('\n')}`);
