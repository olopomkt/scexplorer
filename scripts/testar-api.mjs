// Testes das funções do servidor (api/) sem rede: fetch e banco simulados.
// Uso: node --test scripts/testar-api.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import webpush from 'web-push';
import { origemOk, quem, quemIp } from '../api/_lib/base.mjs';
import { endpointOk, POST as inscreverPOST, DELETE as inscreverDELETE, MAX_POR_CONTA } from '../api/inscrever.mjs';
import { enviarAvisos, avisosDaRodada, horaLocal, TIMEOUT_PUSH_MS } from '../api/_lib/push.mjs';
import { planoDaRodada, coletar, lerCambioErApi, montarEstado } from '../api/_lib/coletor.mjs';

const pedido = (url, { method = 'POST', headers = {}, body } = {}) => new Request(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
const json = (status, corpo) => new Response(corpo === undefined ? null : JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } });

// troca o fetch global durante um teste
async function comFetch(fn, corpo) {
  const antes = globalThis.fetch;
  globalThis.fetch = fn;
  try { return await corpo(); } finally { globalThis.fetch = antes; }
}

test('origemOk: só o app, o dev local e os endereços deste projeto na Vercel', () => {
  const E = { VERCEL_URL: 'scexplorer-abc123-marlon.vercel.app', VERCEL_BRANCH_URL: 'scexplorer-git-main-marlon.vercel.app' };
  const r = (origin, method = 'POST', url = 'https://app.scexplorer.online/api/x') => pedido(url, { method, headers: origin ? { origin } : {} });
  assert.equal(origemOk(r('https://app.scexplorer.online'), E), true);
  assert.equal(origemOk(r('http://localhost:5180'), E), true);
  assert.equal(origemOk(r('http://127.0.0.1:5181'), E), true);
  assert.equal(origemOk(r('https://scexplorer-abc123-marlon.vercel.app'), E), true);
  assert.equal(origemOk(r('https://scexplorer-git-main-marlon.vercel.app'), E), true);
  assert.equal(origemOk(r('http://192.168.2.115:5180', 'POST', 'http://192.168.2.115:5180/api/x'), E), true, 'mesmo host (celular na rede local)');
  assert.equal(origemOk(r('https://qualquer-coisa.vercel.app'), E), false, '*.vercel.app genérico');
  assert.equal(origemOk(r('https://app.scexplorer.online.evil.com'), E), false);
  assert.equal(origemOk(r('null'), E), false);
  assert.equal(origemOk(r(null, 'POST'), E), false, 'POST sem Origin = script');
  assert.equal(origemOk(r(null, 'DELETE'), E), false);
  assert.equal(origemOk(r(null, 'GET'), E), true, 'GET do mesmo site não manda Origin');
});

test('quemIp ignora o navegador; quem usa QUEM_SALT', () => {
  const a = pedido('https://x/api', { headers: { 'x-real-ip': '1.2.3.4', 'user-agent': 'A' } });
  const b = pedido('https://x/api', { headers: { 'x-real-ip': '1.2.3.4', 'user-agent': 'B' } });
  assert.equal(quemIp(a), quemIp(b));
  assert.notEqual(quem(a), quem(b));
  const antes = process.env.QUEM_SALT;
  process.env.QUEM_SALT = 'sal-1'; const h1 = quemIp(a);
  process.env.QUEM_SALT = 'sal-2'; const h2 = quemIp(a);
  if (antes === undefined) delete process.env.QUEM_SALT; else process.env.QUEM_SALT = antes;
  assert.notEqual(h1, h2);
});

test('endpointOk: só serviços de push de verdade', () => {
  for (const ok of ['https://fcm.googleapis.com/fcm/send/abc', 'https://web.push.apple.com/QAbc', 'https://api.push.apple.com/x',
    'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://db5p.notify.windows.com/w/?token=x']) assert.equal(endpointOk(ok), true, ok);
  for (const ruim of ['http://fcm.googleapis.com/x', 'https://evil.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/x',
    'https://fcm.googleapis.com:8443/x', 'https://user:p@fcm.googleapis.com/x', 'https://169.254.169.254/', 'nada', 'https://a.vercel.app/x']) assert.equal(endpointOk(ruim), false, ruim);
});

// ───────────── /api/inscrever ─────────────
const ENV_SB = { SUPABASE_URL: 'https://sb.test', SUPABASE_SECRET_KEY: 'segredo-teste', SUPABASE_PUBLISHABLE_KEY: 'pub-teste' };
function comEnv(E, corpo) {
  const antes = {};
  for (const [k, v] of Object.entries(E)) { antes[k] = process.env[k]; process.env[k] = v; }
  return corpo().finally(() => { for (const [k, v] of Object.entries(antes)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } });
}
const INSCRICAO = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'p'.repeat(87), auth: 'a'.repeat(22) } };
const cab = (extra = {}) => ({ origin: 'https://app.scexplorer.online', 'content-type': 'application/json', ...extra });

test('inscrever: POST sem login = 401 e não grava nada', () => comEnv(ENV_SB, () => comFetch(async (u) => { throw new Error(`não devia chamar ${u}`); }, async () => {
  const r = await inscreverPOST(pedido('https://app.scexplorer.online/api/inscrever', { headers: cab(), body: { inscricao: INSCRICAO } }));
  assert.equal(r.status, 401);
})));

test('inscrever: endpoint fora dos serviços de push = 400', () => comEnv(ENV_SB, () => comFetch(async () => json(500), async () => {
  const r = await inscreverPOST(pedido('https://app.scexplorer.online/api/inscrever', { headers: cab({ authorization: 'Bearer tk' }), body: { inscricao: { ...INSCRICAO, endpoint: 'https://meu-servidor.com/lento' } } }));
  assert.equal(r.status, 400);
})));

test(`inscrever: com login grava com user_id e mantém só ${MAX_POR_CONTA} por conta`, () => comEnv(ENV_SB, () => {
  const chamadas = [];
  return comFetch(async (u, op = {}) => {
    const url = String(u); chamadas.push(`${op.method || 'GET'} ${url.replace('https://sb.test', '')}`);
    if (url.endsWith('/auth/v1/user')) return json(200, { id: 'u-1', email: 'teste@x.com' });
    if (op.method === 'POST' && url.includes('push_inscricoes?on_conflict=endpoint')) { assert.equal(JSON.parse(op.body).user_id, 'u-1'); return json(201); }
    if (url.includes('push_inscricoes?select=id&user_id=eq.u-1')) return json(200, Array.from({ length: 13 }, (_, i) => ({ id: 100 - i })));
    if (op.method === 'DELETE') return json(204);
    return json(500, {});
  }, async () => {
    const r = await inscreverPOST(pedido('https://app.scexplorer.online/api/inscrever', { headers: cab({ authorization: 'Bearer tk' }), body: { inscricao: INSCRICAO, idioma: 'pt' } }));
    assert.equal(r.status, 200);
    const del = chamadas.find((c) => c.startsWith('DELETE'));
    assert.ok(del, 'apagou as mais antigas');
    assert.match(del, /id=in\.\(90,89,88\)/);
  });
}));

test('inscrever: DELETE segue sem login', () => comEnv(ENV_SB, () => comFetch(async (u, op = {}) => (op.method === 'DELETE' ? json(204) : json(500)), async () => {
  const r = await inscreverDELETE(pedido('https://app.scexplorer.online/api/inscrever', { method: 'DELETE', headers: cab(), body: { inscricao: INSCRICAO } }));
  assert.equal(r.status, 200);
})));

// ───────────── push ─────────────
const VAPID = webpush.generateVAPIDKeys();
const E_PUSH = { VAPID_PUBLIC_KEY: VAPID.publicKey, VAPID_PRIVATE_KEY: VAPID.privateKey };
const MEIO_DIA = new Date('2026-12-07T15:00:00Z'); // 12h em Floripa
const ESTADO_INMET = { avisos_inmet: [{ id: 'a1', evento: 'Tempestade', nivel: 'laranja', inicio: '2026-12-07T13:00:00-03:00', fim: '2026-12-07T18:30:00-03:00' }] };

test('push: timeout de 5 s, 404 apaga, erro soma falhas, entregue zera e marca ultimo_envio', async () => {
  const subs = [
    { id: 1, endpoint: 'https://fcm.googleapis.com/1', p256dh: 'x', auth: 'y', idioma: 'es', avisos: {}, falhas: 0 },
    { id: 2, endpoint: 'https://fcm.googleapis.com/2', p256dh: 'x', auth: 'y', idioma: 'en', avisos: {}, falhas: 0 },
    { id: 3, endpoint: 'https://fcm.googleapis.com/3', p256dh: 'x', auth: 'y', idioma: 'pt', avisos: {}, falhas: 3 },
  ];
  const chamadas = [], opcoes = [], corpos = {};
  const db = async (caminho, op = {}) => { chamadas.push({ caminho, ...op }); return caminho.startsWith('push_inscricoes?select') ? subs : null; };
  const enviar = async (s, corpo, op) => {
    opcoes.push(op); corpos[s.endpoint.slice(-1)] = JSON.parse(corpo);
    if (s.endpoint.endsWith('/2')) throw Object.assign(new Error('gone'), { statusCode: 410 });
    if (s.endpoint.endsWith('/3')) throw Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' });
  };
  const { enviados, res } = await enviarAvisos(E_PUSH, db, ESTADO_INMET, null, MEIO_DIA, { enviar });
  assert.ok(enviados['inmet:a1']);
  assert.ok(opcoes.every((o) => o.timeout === TIMEOUT_PUSH_MS));
  assert.deepEqual(res, { novos: 1, entregas: 1, removidas: 1, falhas: 1, adiados: 0, agrupadas: 0, teto: 0 });
  assert.ok(chamadas.some((c) => c.method === 'DELETE' && c.caminho === 'push_inscricoes?id=in.(2)'));
  assert.ok(chamadas.some((c) => c.method === 'PATCH' && c.caminho === 'push_inscricoes?id=in.(1)' && c.body.falhas === 0 && c.body.ultimo_envio));
  assert.ok(chamadas.some((c) => c.method === 'PATCH' && c.caminho === 'push_inscricoes?id=eq.3' && c.body.falhas === 4));
  assert.equal(corpos['1'].titulo, '⚠️ Alerta naranja del INMET: Tormenta', 'evento do INMET traduzido (es), 1 emoji por ser grave');
  assert.equal(corpos['3'].titulo, '⚠️ Alerta laranja do INMET: Tempestade');
});

test('push: textos — INMET em en, hora 12 h em en, chuva em es (onde, até quando e o que fazer)', () => {
  const [a] = avisosDaRodada(ESTADO_INMET, MEIO_DIA);
  assert.equal(a.titulo('en'), 'INMET orange alert: Storm');
  assert.equal(a.texto('en'), 'In Greater Florianópolis, from 1:00 pm until 6:30 pm. Avoid streets that flood and save the beach for later.');
  assert.equal(a.texto('es'), 'En la Gran Florianópolis, desde las 13:00 hasta las 18:30. Evitá calles que se inundan y dejá la playa para otro momento.');
  assert.equal(horaLocal('2026-12-07T12:05:00Z', 'en'), '9:05 am');
  const chuva = avisosDaRodada({ clima: { cond: 'sol', horas: [{ t: '2026-12-07T16:00:00Z', prob: 80, mm: 2 }] } }, MEIO_DIA)[0];
  assert.equal(chuva.titulo('es'), 'Lluvia cerca de las 13:00');
  assert.match(chuva.texto('es'), /^80% de probabilidad en la Gran Florianópolis, hasta las 14:00 aprox\. /);
});

// ───────────── coletor ─────────────
test('planoDaRodada: câmbio de hora em hora, e a falha também espera 1 h', () => {
  const agora = new Date('2026-12-07T20:00:00Z');
  const min = (n) => new Date(agora - n * 6e4).toISOString();
  assert.equal(planoDaRodada({ cambio: { lido_em: min(135) }, cambio_tentado_em: min(12) }, agora).cambio, false, 'falhou há 12 min: não tenta');
  assert.equal(planoDaRodada({ cambio: { lido_em: min(135) }, cambio_tentado_em: min(60) }, agora).cambio, true);
  assert.equal(planoDaRodada({ cambio: { lido_em: min(20) }, cambio_tentado_em: min(20) }, agora).cambio, false);
  assert.equal(planoDaRodada(null, agora).cambio, true);
});

test('câmbio plano B (ExchangeRate-API): reais por unidade = 1/taxa', () => comFetch(async () => json(200, {
  result: 'success', time_last_update_unix: 1796601751, rates: { BRL: 1, USD: 0.2, ARS: 284.025169, CLP: 180, UYU: 7.5, EUR: 0.17 },
}), async () => {
  const c = await lerCambioErApi();
  assert.equal(c.usd, 5); assert.equal(c.fonte, 'ExchangeRate-API');
  assert.equal(c.ars, +(1 / 284.025169).toPrecision(5));
  assert.equal(c.cotado_em, new Date(1796601751000).toISOString());
}));

test('montarEstado: prazo da rodada esgotado não chama a TomTom e mantém os corredores anteriores', async () => {
  const agora = new Date('2026-12-07T15:00:00Z'); // 12h em Floripa (pico)
  const anterior = { rotas: { lido_em: agora.toISOString() }, corredores: { lido_em: '2026-12-07T13:00:00Z', metade: 0, vias: [{ id: 'velha' }] }, transito: { lido_em: agora.toISOString() }, cambio: { lido_em: agora.toISOString() } };
  const urls = [];
  await comFetch(async (u) => { urls.push(String(u)); return json(500, {}); }, async () => {
    const { estado, leu } = await montarEstado({}, { anterior, agora, prazo: Date.now() - 1 });
    assert.ok(leu.includes('corredores'));
    assert.match(estado.falhas.corredores, /prazo/);
    assert.deepEqual(estado.corredores.vias, [{ id: 'velha' }]);
    assert.ok(!urls.some((x) => x.includes('calculateRoute')), 'nenhuma chamada de Routing depois do prazo');
  });
});

test('coletar: AwesomeAPI 429 cai no plano B, grava estado com cambio_tentado_em e a coleta explica o que leu', async () => {
  const E = { SUPABASE_URL: 'https://sb.test', SUPABASE_SECRET_KEY: 'segredo-teste' }; // sem VAPID: push pulado
  const gravados = [];
  await comFetch(async (u, op = {}) => {
    const url = String(u);
    if (url.startsWith('https://sb.test/rest/v1/')) {
      const c = url.slice('https://sb.test/rest/v1/'.length);
      if (c.startsWith('estado?')) return json(200, []);
      if (c.startsWith('relatos?')) return json(200, []);
      if (op.method === 'POST') { gravados.push({ c, body: JSON.parse(op.body) }); return json(201); }
      return json(204);
    }
    if (url.includes('awesomeapi')) return json(429, {});
    if (url.includes('open.er-api.com')) return json(200, { result: 'success', time_last_update_unix: 1796601751, rates: { USD: 0.2, ARS: 284, CLP: 180, UYU: 7.5, EUR: 0.17 } });
    if (url.includes('inmet')) return json(200, { hoje: [], futuro: [] });
    return json(500, {}); // clima, mar, TomTom: falham (fica o anterior = nada)
  }, async () => {
    const { estado, gravacao } = await coletar(E, { log: () => {} });
    assert.equal(gravacao.estado, true);
    assert.equal(estado.cambio.fonte, 'ExchangeRate-API');
    assert.ok(estado.cambio_tentado_em);
    assert.ok(Array.isArray(gravacao.leu) && gravacao.leu.includes('cambio') && gravacao.leu.includes('transito'));
    const ordem = gravados.map((g) => g.c.split('?')[0]);
    assert.equal(ordem[0], 'estado', 'estado gravado primeiro');
    const coleta = gravados.find((g) => g.c === 'coletas');
    assert.ok(coleta.body.detalhes.leu);
    assert.equal(estado.falhas.cambio, undefined);
  });
});
