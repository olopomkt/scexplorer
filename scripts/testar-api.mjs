// Testes das funções do servidor (api/) sem rede: fetch e banco simulados.
// Uso: node --test scripts/testar-api.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import webpush from 'web-push';
import { origemOk, quem, quemIp } from '../api/_lib/base.mjs';
import { endpointOk, POST as inscreverPOST, DELETE as inscreverDELETE, MAX_POR_CONTA } from '../api/inscrever.mjs';
import { enviarAvisos, avisosDaRodada, horaLocal, TIMEOUT_PUSH_MS } from '../api/_lib/push.mjs';
import { planoDaRodada, coletar, lerCambioErApi, montarEstado, montarCadeias, cadeiasDaVez, rotasDoGrupo, GRUPOS_ROTAS, viasDaRota, distanciaConfere, CORREDORES, JUNTOS, CADEIA_MAX_VIAS } from '../api/_lib/coletor.mjs';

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

// ---------- vias encadeadas (16/12/2026): uma chamada de Routing lê várias vias ----------
// perna falsa da TomTom: `n` pontos, metros e segundos
const perna = (n, metros, seg, livre = seg, lat0 = -27.6) => ({
  summary: { lengthInMeters: metros, travelTimeInSeconds: seg, noTrafficTravelTimeInSeconds: livre, historicTrafficTravelTimeInSeconds: seg, trafficDelayInSeconds: seg - livre },
  points: Array.from({ length: n }, (_, i) => ({ latitude: lat0 + i * 1e-3, longitude: -48.6 })),
});

test('montarCadeias: toda via em exatamente uma cadeia, no máximo CADEIA_MAX_VIAS, e o par de JUNTOS na mesma paridade', () => {
  const cads = montarCadeias();
  const ids = cads.flat().map((c) => c.id);
  assert.equal(ids.length, CORREDORES.length);
  assert.equal(new Set(ids).size, CORREDORES.length);
  assert.ok(cads.every((c) => c.length >= 1 && c.length <= CADEIA_MAX_VIAS));
  for (const par of JUNTOS) {
    const [i, j] = par.map((id) => cads.findIndex((c) => c.some((x) => x.id === id)));
    assert.ok(i >= 0 && j >= 0, par.join('+'));
    assert.equal(i % 2, j % 2, `${par.join(' e ')} são lidos na mesma rodada`);
  }
  assert.ok(cads.length < CORREDORES.length, 'encadear reduz o número de chamadas');
  assert.deepEqual(montarCadeias().map((c) => c.map((x) => x.id)), cads.map((c) => c.map((x) => x.id)), 'determinístico');
});

test('cadeiasDaVez: a via não troca de metade às 15 h (manhã e tarde leem as mesmas vias em cada metade)', () => {
  for (const m of [0, 1]) {
    const manha = cadeiasDaVez(m).flat().map((c) => c.id).sort();
    const tarde = cadeiasDaVez(m, { volta: true }).flat().map((c) => c.id).sort();
    assert.deepEqual(tarde, manha, `metade ${m}`);
  }
  const todas = [...cadeiasDaVez(0), ...cadeiasDaVez(1)].flat().map((c) => c.id);
  assert.equal(new Set(todas).size, CORREDORES.length);
  for (const par of JUNTOS) {
    const em = (id) => [0, 1].find((m) => cadeiasDaVez(m).flat().some((c) => c.id === id));
    assert.equal(em(par[0]), em(par[1]), `${par.join(' e ')} na mesma metade`);
  }
  // à tarde a cadeia liga pelo sentido da volta: idaVolta começa em b
  for (const cad of cadeiasDaVez(0, { volta: true })) assert.ok(!cad.some((c) => c.soloVolta) || cad.length === 1, 'soloVolta vai sozinha à tarde');
});

test('viasDaRota: cada via soma só as próprias pernas (a ligação fica de fora) e recorta os trechos lentos', () => {
  const A = { id: 'A', cidade: 'floripa', via: 'Via A', a: [0, 0], meio: [0, 1], b: [0, 2], m: 1500 };
  const B = { id: 'B', cidade: 'saojose', via: 'Via B', a: [1, 0], b: [1, 1], m: 800, idaVolta: true, de: 'X', para: 'Praia' };
  // waypoints: A.a, A.meio, A.b, B.a, B.b → pernas: A1, A2, ligação, B1
  const r = {
    legs: [perna(5, 700, 60), perna(5, 800, 90, 60), perna(10, 3000, 400), perna(4, 800, 200, 80)],
    // índices no flatMap: A = 0..9, ligação = 10..19, B = 20..23
    sections: [
      { sectionType: 'TRAFFIC', startPointIndex: 6, endPointIndex: 15, simpleCategory: 'JAM', delayInSeconds: 120, magnitudeOfDelay: 2 }, // A → ligação: recorta em 9
      { sectionType: 'TRAFFIC', startPointIndex: 12, endPointIndex: 18, simpleCategory: 'JAM' }, // só na ligação: some
      { sectionType: 'TRAFFIC', startPointIndex: 21, endPointIndex: 23, simpleCategory: 'ROAD_CLOSURE' },
    ],
  };
  const [va, vb] = viasDaRota([A, B], r, { volta: false, agora: new Date('2026-12-16T12:00:00Z') });
  assert.equal(va.km, 1.5); assert.equal(va.min, 3); assert.equal(va.livre_min, 2);
  assert.equal(va.lentos.length, 1); assert.equal(va.lentos[0].linha.length, 4, 'pontos 6..9, sem entrar na ligação');
  assert.equal(va.lentos[0].atraso_min, 1, 'atraso rateado: 3 de 9 intervalos da seção caem na via (120 s × 3/9 = 40 s)');
  assert.equal(va.linha.length, 10);
  assert.equal(va.desvio, undefined);
  assert.equal(vb.km, 0.8); assert.equal(vb.min, 3); assert.equal(vb.estado, 'fechado');
  assert.equal(vb.sentido, 'ida'); assert.equal(vb.para, 'Praia');
  assert.equal(vb.linha.length, 4);
});

test('viasDaRota: distância fora da referência marca desvio (será relida sozinha); via sozinha nunca é desvio', () => {
  const A = { id: 'A', a: [0, 0], b: [0, 1], m: 1000 };
  const B = { id: 'B', a: [1, 0], b: [1, 1], m: 1000 };
  const r = { legs: [perna(3, 1400, 100), perna(3, 500, 50), perna(3, 1050, 100)], sections: [] }; // A com retorno (+40%)
  const [va, vb] = viasDaRota([A, B], r, { volta: false, agora: new Date() });
  assert.equal(va.desvio, true);
  assert.equal(vb.desvio, undefined, '5% de diferença confere');
  const [so] = viasDaRota([A], { legs: [perna(3, 1400, 100)], sections: [] }, { volta: false, agora: new Date() });
  assert.equal(so.desvio, undefined);
  assert.equal(distanciaConfere({ m: 400 }, 540), true, 'via curta: folga mínima de 150 m');
  assert.equal(distanciaConfere({ m: 400 }, 600), false);
});

test('montarEstado: via com desvio na cadeia é relida sozinha na mesma rodada', async () => {
  const agora = new Date('2026-12-07T15:00:00Z'); // 12h em Floripa (pico)
  const anterior = { rotas: { lido_em: agora.toISOString() }, corredores: { lido_em: '2026-12-07T13:00:00Z', metade: 1, vias: [] }, transito: { lido_em: agora.toISOString() }, cambio: { lido_em: agora.toISOString() } };
  const cads = cadeiasDaVez(0, { ciclo: 0 });
  const longa = cads.find((c) => c.length > 1 && c[0].m);
  assert.ok(longa, 'há cadeia com mais de uma via e referência de distância');
  // lista de pontos (como vai na URL, sentido da manhã) → cadeia; cada via sozinha também (a releitura)
  const chave = (cad) => cad.flatMap((x) => [x.a, x.meio, x.b].filter(Boolean)).map((p) => `${p[0]},${p[1]}`).join(':');
  const porPontos = new Map([...CORREDORES.map((c) => [chave([c]), [c]]), ...cads.map((c) => [chave(c), c])]);
  await comFetch(async (u) => {
    const url = String(u);
    if (!url.includes('calculateRoute')) return json(500, {});
    const cad = porPontos.get(url.split('/calculateRoute/')[1].split('/json')[0]);
    assert.ok(cad, 'pedido com pontos de uma cadeia conhecida');
    const legs = [];
    cad.forEach((c, k) => {
      const n = [c.a, c.meio, c.b].filter(Boolean).length - 1;
      // a 1ª via da cadeia "longa" vem com o dobro da distância quando lida em cadeia
      const fator = cad === longa && k === 0 ? 2 : 1;
      for (let i = 0; i < n; i++) legs.push(perna(3, ((c.m || 1000) * fator) / n, 60));
      if (k < cad.length - 1) legs.push(perna(3, 500, 30));
    });
    return json(200, { routes: [{ legs, sections: [] }] });
  }, async () => {
    const { estado } = await montarEstado({ TOMTOM_KEY: 'x' }, { anterior, agora, prazo: Date.now() + 30e3 });
    const co = estado.corredores;
    assert.deepEqual(co.relidas, [longa[0].id]);
    const v = co.vias.find((x) => x.id === longa[0].id);
    assert.equal(v.desvio, undefined);
    assert.equal(v.km, Math.round(longa[0].m / 100) / 10, 'a releitura sozinha vale');
    assert.equal(co.chamadas, cads.length + 1, 'uma chamada por cadeia + 1 releitura');
  });
});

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

test('rotasDoGrupo: Porto Belo e Bombinhas saem da mesma chamada, na ida e na volta', () => {
  const grupo = GRUPOS_ROTAS.find((g) => g.length === 2);
  assert.deepEqual(grupo.map((r) => r.id), ['portobelo', 'bombinhas']);
  const leg = (min, km) => ({ summary: { lengthInMeters: km * 1000, travelTimeInSeconds: min * 60, noTrafficTravelTimeInSeconds: min * 50, historicTrafficTravelTimeInSeconds: min * 55, trafficDelayInSeconds: 60 } });
  const ida = rotasDoGrupo(grupo, { legs: [leg(70, 60), leg(20, 9)] }, false);
  assert.deepEqual(ida.map((r) => [r.min, r.km]), [[70, 60], [90, 69]]);
  const volta = rotasDoGrupo(grupo, { legs: [leg(25, 9), leg(80, 60)] }, true); // Bombinhas → Porto Belo → Centro
  assert.deepEqual(volta.map((r) => [r.min, r.km]), [[80, 60], [105, 69]]);
});

test('vias raras: cada ciclo lê metade e os dois ciclos juntos leem todas', () => {
  const ids = (ciclo) => [0, 1].flatMap((m) => cadeiasDaVez(m, { ciclo })).flat().map((c) => c.id);
  assert.equal(new Set([...ids(0), ...ids(1)]).size, CORREDORES.length);
  assert.ok(ids(0).length < CORREDORES.length);
});
