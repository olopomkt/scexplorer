// Testes dos avisos no celular SEM rede: regras da rodada (rotas e abas, cidade do trânsito), silêncio das 22h às 7h,
// teto diário (por pessoa e o de reserva sem a migration 008), agrupamento e o endpoint de notificação de teste.
// Banco e envio são simulados (nenhuma chamada a serviço de push nem ao Supabase).
// Uso: node --test scripts/testar-avisos.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import webpush from 'web-push';
import { avisosDaRodada, enviarAvisos, corpoNotificacao } from '../api/_lib/push.mjs';
import { tratar as testePush, INTERVALO_TESTE_MS } from '../api/avisos-teste.mjs';
import { POST as inscreverPOST } from '../api/inscrever.mjs';
import { cidadeDoPonto, cidadeInteressa, cidadesValidas, emSilencio, rotaTransito } from '../src/dados/avisos-regras.js';

const VAPID = webpush.generateVAPIDKeys();
const E = { VAPID_PUBLIC_KEY: VAPID.publicKey, VAPID_PRIVATE_KEY: VAPID.privateKey };
const MEIO_DIA = new Date('2026-12-07T15:00:00Z'); // 12h em Floripa
const ONZE_DA_NOITE = new Date('2026-12-08T02:00:00Z'); // 23h do dia 07 em Floripa
const SETE_DA_MANHA = new Date('2026-12-08T10:00:00Z'); // 7h do dia 08
const KOBRASOL = [-27.6009, -48.6163]; // São José
const inc = (ponto, extra = {}) => ({ tipo: 'acidente', atraso_min: 15, km: 1, vias: ['BR-101'], de: 'Kobrasol / Campinas', ponto, ...extra });
const inmet = (id, nivel, inicio, fim, evento = 'Chuvas Intensas') => ({ id, evento, nivel, inicio, fim });
const sub = (id, avisos = {}, extra = {}) => ({ id, endpoint: `https://fcm.googleapis.com/fcm/send/${id}`, p256dh: 'p', auth: 'a', idioma: 'es', avisos, falhas: 0, ...extra });

// banco simulado: devolve as inscrições no select e registra as escritas; semColunas = banco sem a migration 008
function banco(subs, { semColunas = false } = {}) {
  const escritas = [];
  const db = async (caminho, op = {}) => {
    if (caminho.startsWith('push_inscricoes?select')) {
      if (semColunas && caminho.includes('envios_dia')) throw new Error('supabase 400: {"code":"42703","message":"column push_inscricoes.envios_dia does not exist"}');
      return subs;
    }
    escritas.push({ caminho, ...op });
    return null;
  };
  return { db, escritas };
}
// envio simulado: guarda o corpo por inscrição
function envio() {
  const caixa = {};
  const enviar = async (s, corpo, op) => { (caixa[s.endpoint.split('/').pop()] ||= []).push({ corpo: JSON.parse(corpo), op }); };
  return { caixa, enviar };
}

// ───────────── regras da rodada ─────────────
test('regras: silêncio das 22h às 7h e lista de cidades válida', () => {
  assert.deepEqual([21, 22, 23, 0, 6, 7].map(emSilencio), [false, true, true, true, true, false]);
  assert.equal(cidadesValidas(undefined), null, 'sem escolha = todas');
  assert.equal(cidadesValidas([]), null, 'vazia = padrão');
  assert.equal(cidadeInteressa(null, 'floripa'), true, 'padrão recebe a Grande Florianópolis');
  assert.equal(cidadeInteressa(null, null), true, 'padrão recebe incidente sem cidade');
  assert.equal(cidadeInteressa(null, 'bombinhas'), false, 'litoral norte só para quem escolhe');
  assert.equal(cidadeInteressa(cidadesValidas(['bombinhas', 'gcr']), 'bombinhas'), true);
  assert.deepEqual(cidadesValidas(['saojose', 'x', 'saojose']), ['saojose']);
  assert.equal(rotaTransito('saojose', 'incidentes'), '/transito?modo=incidentes&cidade=saojose');
  assert.equal(rotaTransito(null), '/transito');
});

test('rotas: cada aviso abre a tela e a aba certas, com botões', () => {
  const e = {
    avisos_inmet: [inmet('a1', 'amarelo', '2026-12-07T10:00:00-03:00', '2026-12-07T20:00:00-03:00')],
    clima: { cond: 'sol', horas: [{ t: '2026-12-07T16:00:00Z', prob: 80, mm: 2 }, { t: '2026-12-07T17:00:00Z', prob: 65, mm: 1 }] },
    transito: { incidentes: [inc(KOBRASOL)] },
    mar: { regioes: { leste: { onda_m: 2.3 }, sul: { onda_m: 2.1 } } },
  };
  const l = avisosDaRodada(e, MEIO_DIA);
  const por = Object.fromEntries(l.map((a) => [a.chave.split(':')[0], a]));
  assert.equal(por.inmet.url, '/avisos');
  assert.deepEqual(por.inmet.acoes.map((x) => x.url), ['/clima']);
  assert.equal(por.chuva.url, '/clima');
  assert.deepEqual(por.chuva.acoes.map((x) => [x.acao, x.url]), [['horas', '/clima'], ['plano', '/mi-dia?aba=lluvia']]);
  assert.match(por.chuva.texto('pt'), /até as 15:00 aprox\./, 'até quando: fim da sequência de horas com chuva provável');
  assert.equal(por.inc.cidade, 'saojose');
  assert.equal(por.inc.url, '/transito?cidade=saojose');
  assert.deepEqual(por.inc.acoes.map((x) => x.url), ['/transito?cidade=saojose', '/transito?modo=incidentes&cidade=saojose']);
  assert.equal(por.inc.titulo('es'), 'Accidente en la BR-101 · São José');
  assert.equal(por.inc.texto('en'), 'Near Kobrasol (+15 min delay). If you are heading that way, check the map and take another route.');
  assert.equal(por.mar.url, '/clima');
  assert.equal(por.mar.texto('es').startsWith('Hoy en las playas de mar abierto del Este y Sur de la Isla.'), true);
  // no máximo 1 emoji no título
  for (const a of l) for (const lg of ['es', 'pt', 'en']) assert.ok((corpoNotificacao([a], lg).titulo.match(/\p{Extended_Pictographic}/gu) || []).length <= 1, a.chave);
});

test('cidade do incidente: contorno oficial; fora das 5, a via monitorada mais perto (até 5 km); longe = nenhuma', () => {
  assert.equal(cidadeDoPonto(KOBRASOL, {}), 'saojose');
  assert.equal(cidadeDoPonto([-27.6455, -48.6697], {}), 'palhoca');
  const estado = { corredores: { vias: [{ id: 'pal-guarda', cidade: 'palhoca', linha: [[-27.9050, -48.6300], [-27.94, -48.66]] }] }, transito: { trechos: [{ id: 'sc410gcr', linha: [[-27.37, -48.595]] }] } };
  assert.equal(cidadeDoPonto([-27.9620, -48.6840], estado), 'palhoca', 'Paulo Lopes, a ~3 km do acesso à Guarda');
  assert.equal(cidadeDoPonto([-26.9072, -48.6606], estado), null, 'Itajaí: longe de tudo');
});

// ───────────── envio ─────────────
test('cidade: trânsito só para quem escolheu a cidade (ou todas); tipo desligado não recebe', async () => {
  const subs = [sub(1), sub(2, { cidades: ['palhoca'] }), sub(3, { cidades: ['saojose', 'biguacu'] }), sub(4, { transito: false })];
  const { db } = banco(subs), { caixa, enviar } = envio();
  const { res } = await enviarAvisos(E, db, { transito: { incidentes: [inc(KOBRASOL)] } }, null, MEIO_DIA, { enviar });
  assert.deepEqual(Object.keys(caixa).sort(), ['1', '3']);
  assert.equal(caixa[1][0].corpo.url, '/transito?cidade=saojose');
  assert.equal(caixa[1][0].corpo.acoes[0].title, 'Ver mapa');
  assert.equal(res.entregas, 2);
});

test('agrupamento: 2+ avisos na mesma rodada = 1 notificação com a lista; 1 aviso = ele mesmo', async () => {
  const e = { clima: { cond: 'sol', horas: [{ t: '2026-12-07T16:00:00Z', prob: 80, mm: 2 }] }, transito: { incidentes: [inc(KOBRASOL)] } };
  const subs = [sub(1), sub(2, { transito: false }, { idioma: 'pt' })];
  const { db } = banco(subs), { caixa, enviar } = envio();
  const { res } = await enviarAvisos(E, db, e, null, MEIO_DIA, { enviar });
  assert.equal(caixa[1].length, 1, 'uma notificação só');
  const g = caixa[1][0].corpo;
  assert.equal(g.titulo, '2 avisos nuevos'); assert.equal(g.url, '/avisos'); assert.equal(g.tag, 'grupo');
  assert.deepEqual(g.texto.split('\n'), ['· Lluvia cerca de las 13:00', '· Accidente en la BR-101 · São José']);
  assert.equal(caixa[2][0].corpo.titulo, '🌧️ Chuva perto das 13:00');
  assert.equal(caixa[2][0].corpo.tag, 'chuva');
  assert.equal(res.agrupadas, 1);
});

test('silêncio: às 23h só o INMET grave passa; o resto espera as 7h e sai se ainda fizer sentido; quem desligou o silêncio recebe na hora', async () => {
  const e = {
    avisos_inmet: [
      inmet('g', 'vermelho', '2026-12-07T22:00:00-03:00', '2026-12-08T06:00:00-03:00', 'Tempestade'),
      inmet('y', 'amarelo', '2026-12-07T22:00:00-03:00', '2026-12-08T18:00:00-03:00'),
      inmet('curto', 'amarelo', '2026-12-07T22:00:00-03:00', '2026-12-08T03:00:00-03:00', 'Vendaval'),
    ],
  };
  const subs = [sub(1), sub(2, { silencio: false })];
  let b = banco(subs), env = envio();
  const r1 = await enviarAvisos(E, b.db, e, null, ONZE_DA_NOITE, { enviar: env.enviar });
  assert.equal(env.caixa[1].length, 1);
  assert.equal(env.caixa[1][0].corpo.tag, 'inmet-g', 'silenciosa: só o vermelho');
  assert.equal(env.caixa[2][0].corpo.titulo, '⚠️ 3 avisos nuevos', 'sem silêncio: os 3, agrupados');
  assert.deepEqual(Object.keys(r1.adiados).sort(), ['inmet:curto', 'inmet:y']);
  assert.equal(r1.res.adiados, 2);
  // 7h: o amarelo longo ainda vale → sai para quem estava em silêncio; o curto acabou às 3h → cai
  b = banco(subs); env = envio();
  const r2 = await enviarAvisos(E, b.db, e, { push_enviados: r1.enviados, push_adiados: r1.adiados, push_dia: r1.dia }, SETE_DA_MANHA, { enviar: env.enviar });
  assert.deepEqual(Object.keys(env.caixa), ['1'], 'quem já recebeu de noite não recebe de novo');
  assert.equal(env.caixa[1][0].corpo.tag, 'inmet-y');
  assert.deepEqual(r2.adiados, {}, 'adiado enviado ou sem sentido sai da lista');
});

test('teto por pessoa (migration 008): 4 por dia, grave fora da conta, contador grava e zera no dia seguinte', async () => {
  const e = {
    avisos_inmet: [inmet('g', 'laranja', '2026-12-07T10:00:00-03:00', '2026-12-07T20:00:00-03:00', 'Tempestade')],
    transito: { incidentes: [inc(KOBRASOL)] },
  };
  const subs = [sub(1, {}, { envios_dia: 4, envios_data: '2026-12-07' }), sub(2, {}, { envios_dia: 3, envios_data: '2026-12-07' }), sub(3, {}, { envios_dia: 9, envios_data: '2026-12-06' })];
  const { db, escritas } = banco(subs), { caixa, enviar } = envio();
  const { res } = await enviarAvisos(E, db, e, null, MEIO_DIA, { enviar });
  assert.equal(caixa[1][0].corpo.tag, 'inmet-g', 'teto batido: só o grave');
  assert.equal(caixa[2][0].corpo.tag, 'grupo', 'abaixo do teto: grave + trânsito juntos');
  assert.equal(caixa[3][0].corpo.tag, 'grupo', 'contador de ontem não vale hoje');
  assert.equal(res.teto, 1);
  const patch = (n) => escritas.find((x) => x.method === 'PATCH' && x.body.envios_dia === n);
  assert.equal(patch(4).caminho, 'push_inscricoes?id=in.(1,2)', 'só grave não soma (1 fica em 4); 2 vai de 3 para 4');
  assert.equal(patch(1).caminho, 'push_inscricoes?id=in.(3)');
  assert.equal(patch(1).body.envios_data, '2026-12-07');
});

test('teto sem a migration 008: vale pela rodada (estado.push_dia) e o envio segue funcionando', async () => {
  const e = { transito: { incidentes: [inc(KOBRASOL)] } };
  let b = banco([sub(1)], { semColunas: true }), env = envio();
  const r1 = await enviarAvisos(E, b.db, e, { push_dia: { data: '2026-12-07', n: 2 } }, MEIO_DIA, { enviar: env.enviar });
  assert.equal(env.caixa[1].length, 1);
  assert.deepEqual(r1.dia, { data: '2026-12-07', n: 3 });
  assert.equal(r1.res.teto_modo, 'rodada');
  assert.ok(b.escritas.every((x) => !('envios_dia' in (x.body || {}))), 'nunca grava coluna que não existe');
  b = banco([sub(1)], { semColunas: true }); env = envio();
  const r2 = await enviarAvisos(E, b.db, { transito: { incidentes: [inc(KOBRASOL, { tipo: 'fechada', vias: ['SC-401'] })] } }, { push_dia: { data: '2026-12-07', n: 4 } }, MEIO_DIA, { enviar: env.enviar });
  assert.equal(env.caixa[1], undefined, '4 rodadas no dia: ninguém recebe mais');
  assert.equal(r2.res.teto, 1);
});

test('inscrever: silêncio e cidades vão no JSON avisos (sem coluna nova)', async () => {
  const antes = { ...process.env }, fetchAntes = globalThis.fetch;
  Object.assign(process.env, { SUPABASE_URL: 'https://sb.test', SUPABASE_SECRET_KEY: 'segredo', SUPABASE_PUBLISHABLE_KEY: 'pub' });
  let gravado;
  globalThis.fetch = async (u, op = {}) => {
    const url = String(u);
    if (url.endsWith('/auth/v1/user')) return Response.json({ id: 'u-1' });
    if (op.method === 'POST' && url.includes('push_inscricoes?on_conflict=endpoint')) { gravado = JSON.parse(op.body); return new Response(null, { status: 201 }); }
    if (url.includes('push_inscricoes?select=id&user_id')) return Response.json([{ id: 1 }]);
    return new Response('[]', { status: 200 });
  };
  try {
    const r = await inscreverPOST(new Request('https://app.scexplorer.online/api/inscrever', {
      method: 'POST', headers: { origin: 'https://app.scexplorer.online', authorization: 'Bearer tk', 'content-type': 'application/json' },
      body: JSON.stringify({ inscricao: { endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: 'p', auth: 'a' } }, avisos: { mar: false }, silencio: false, cidades: ['gcr', 'nada'] }),
    }));
    assert.equal(r.status, 200);
    assert.deepEqual(gravado.avisos, { chuva: true, uv: true, transito: true, mar: false, silencio: false, cidades: ['gcr'] });
  } finally { globalThis.fetch = fetchAntes; for (const k of ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'SUPABASE_PUBLISHABLE_KEY']) if (antes[k] === undefined) delete process.env[k]; else process.env[k] = antes[k]; }
});

// ───────────── /api/avisos-teste ─────────────
const E_TESTE = { ...E, SUPABASE_URL: 'https://sb.test', SUPABASE_SECRET_KEY: 'segredo', SUPABASE_PUBLISHABLE_KEY: 'pub' };
const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/meu';
const pedidoTeste = ({ origin = 'https://app.scexplorer.online', token = 'bom', body = { inscricao: { endpoint: ENDPOINT }, idioma: 'en' } } = {}) => new Request('https://app.scexplorer.online/api/avisos-teste', {
  method: 'POST', headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body),
});
async function comBanco({ dono = 'u1', carimbou = true } = {}, corpo) {
  const antes = globalThis.fetch, chamadas = [];
  globalThis.fetch = async (u, op = {}) => {
    const url = String(u), m = op.method || 'GET';
    chamadas.push(`${m} ${url.replace('https://sb.test', '')}`);
    if (url.endsWith('/auth/v1/user')) return new Headers(op.headers).get('authorization') === 'Bearer bom' ? Response.json({ id: 'u1' }) : new Response('{}', { status: 401 });
    if (m === 'GET' && url.includes('/rest/v1/push_inscricoes?select=')) return Response.json([{ id: 7, p256dh: 'p', auth: 'a', idioma: 'pt', user_id: dono }]);
    if (m === 'PATCH') return Response.json(carimbou ? [{ id: 7 }] : []);
    if (m === 'DELETE') return new Response(null, { status: 204 });
    return new Response('?', { status: 500 });
  };
  try { return await corpo(chamadas); } finally { globalThis.fetch = antes; }
}

test('avisos-teste: sem origem do app = 403; sem sessão = 401; inscrição de outra conta = 403 (nada enviado)', async () => {
  let enviados = 0;
  const enviar = async () => { enviados++; };
  await comBanco({}, async () => {
    assert.equal((await testePush(pedidoTeste({ origin: 'https://outro.site' }), { E: E_TESTE, enviar })).status, 403);
    assert.equal((await testePush(pedidoTeste({ origin: null }), { E: E_TESTE, enviar })).status, 403);
    assert.equal((await testePush(pedidoTeste({ token: 'ruim' }), { E: E_TESTE, enviar })).status, 401);
    assert.equal((await testePush(pedidoTeste({ body: { inscricao: { endpoint: 'https://meu-servidor.com/x' } } }), { E: E_TESTE, enviar })).status, 400);
  });
  await comBanco({ dono: 'outra' }, async () => {
    assert.equal((await testePush(pedidoTeste(), { E: E_TESTE, enviar })).status, 403);
  });
  assert.equal(enviados, 0);
});

test('avisos-teste: manda 1 push só para aquela inscrição, no idioma pedido; 2º no mesmo minuto = 429', async () => {
  const caixa = [];
  const enviar = async (s, corpo, op) => { caixa.push({ s, corpo: JSON.parse(corpo), op }); };
  const agora = new Date('2026-12-07T15:00:00Z');
  await comBanco({}, async (chamadas) => {
    const r = await testePush(pedidoTeste(), { E: E_TESTE, enviar, agora });
    assert.equal(r.status, 200);
    assert.equal(caixa.length, 1);
    assert.equal(caixa[0].s.endpoint, ENDPOINT);
    assert.equal(caixa[0].corpo.titulo, 'SC Explorer test');
    assert.equal(caixa[0].corpo.url, '/avisos');
    const patch = chamadas.find((c) => c.startsWith('PATCH'));
    assert.ok(patch.includes(`or=(ultimo_envio.is.null,ultimo_envio.lt.${new Date(agora - INTERVALO_TESTE_MS).toISOString()})`), 'carimbo condicional de 1 minuto');
  });
  await comBanco({ carimbou: false }, async () => {
    const r = await testePush(pedidoTeste(), { E: E_TESTE, enviar, agora });
    assert.equal(r.status, 429);
    assert.equal(caixa.length, 1, 'não mandou de novo');
  });
});

test('avisos-teste: serviço de push esqueceu o aparelho (410) → apaga a inscrição e avisa', async () => {
  const enviar = async () => { throw Object.assign(new Error('gone'), { statusCode: 410 }); };
  await comBanco({}, async (chamadas) => {
    const r = await testePush(pedidoTeste(), { E: E_TESTE, enviar });
    assert.equal(r.status, 410);
    assert.ok(chamadas.some((c) => c.startsWith('DELETE') && c.includes('push_inscricoes?id=eq.7')));
  });
});
