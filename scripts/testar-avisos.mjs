// Testes dos avisos no celular SEM rede: regras da rodada (rotas e abas, cidade do trânsito), silêncio das 22h às 7h,
// filas com a saída pronta, ritmo de 3 a 6 por dia, teto por pessoa, agrupamento e o endpoint de notificação de teste.
// Banco e envio são simulados (nenhuma chamada a serviço de push nem ao Supabase).
// Uso: node --test scripts/testar-avisos.mjs
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import webpush from 'web-push';
import { avisosDaRodada, enviarAvisos, corpoNotificacao, escolher } from '../api/_lib/push.mjs';
import { filas, saida, alivia, aprenderPerfil } from '../src/motor/situacoes.js';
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

// banco simulado: devolve as inscrições no select e registra as escritas
function banco(subs) {
  const escritas = [];
  const db = async (caminho, op = {}) => {
    if (caminho.startsWith('push_inscricoes?select')) return subs;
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
// o relógio do app inteiro na hora do teste (lotação e idade das leituras usam Date)
const as = (iso, fn) => async () => { mock.timers.enable({ apis: ['Date'], now: Date.parse(iso) }); try { return await fn(new Date(iso)); } finally { mock.timers.reset(); } };
const via = (id, min, usual_min, extra = {}) => ({ id, via: id, de: 'A', para: 'B', cidade: 'floripa', km: 4, min, usual_min, livre_min: usual_min, estado: 'pesado', praia: false, sentido: 'fixo', linha: [[-27.6, -48.46], [-27.61, -48.46]], ...extra });
const comVias = (iso, ...vs) => ({ atualizado: iso, corredores: { vias: vs.map((v) => ({ lido_em: iso, ...v })) } });
const RENDEIRAS = via('fl-rendeiras', 40, 8, { via: 'Av. das Rendeiras', de: 'Joaquina', para: 'Lagoa', praia: true, sentido: 'volta' });
const RIO_VERMELHO = via('fl-riovermelho', 32, 33, { via: 'SC-406', praia: true, linha: [[-27.5, -48.42], [-27.52, -48.42]] });
const recebeu = (escritas, id) => escritas.find((x) => x.method === 'PATCH' && x.caminho.match(/\((.*)\)/)[1].split(',').includes(String(id)))?.body;

test('cidade: trânsito só para quem escolheu a cidade (ou todas); tipo desligado não recebe', async () => {
  const subs = [sub(1), sub(2, { cidades: ['palhoca'] }), sub(3, { cidades: ['saojose', 'biguacu'] }), sub(4, { transito: false }), sub(5, { base: 'bombinhas' })];
  const { db } = banco(subs), { caixa, enviar } = envio();
  const res = await enviarAvisos(E, db, { transito: { incidentes: [inc(KOBRASOL)] } }, MEIO_DIA, { enviar });
  assert.deepEqual(Object.keys(caixa).sort(), ['1', '3']);
  assert.equal(caixa[1][0].corpo.url, '/transito?cidade=saojose');
  assert.equal(caixa[1][0].corpo.acoes[0].title, 'Ver mapa');
  assert.equal(res.entregas, 2);
});

test('fechamento antigo não é notícia; acidente com o Contorno livre já sai com o desvio', as('2026-12-07T15:00:00Z', async (agora) => {
  const velho = inc(KOBRASOL, { tipo: 'fechada', inicio: '2026-01-01T00:00:00Z' });
  assert.equal(avisosDaRodada({ transito: { incidentes: [velho] } }, agora).length, 0);
  const e = { ...comVias(agora.toISOString(), via('sj-contorno', 37, 37, { via: 'Contorno Viário (BR-101)', cidade: 'saojose' })), transito: { incidentes: [inc(KOBRASOL)] } };
  assert.match(avisosDaRodada(e, agora)[0].texto('pt'), /Se estiver só de passagem, vá por Contorno Viário \(BR-101\): 37 min, sem fila\./);
}));

test('agrupamento: o principal manda e os outros viram linhas', async () => {
  const e = { clima: { cond: 'sol', horas: [{ t: '2026-12-07T16:00:00Z', prob: 80, mm: 2 }] }, transito: { incidentes: [inc(KOBRASOL)] } };
  const { db, escritas } = banco([sub(1, { praia: false }), sub(2, { praia: false, transito: false }, { idioma: 'pt' })]), { caixa, enviar } = envio();
  const res = await enviarAvisos(E, db, e, MEIO_DIA, { enviar });
  assert.equal(caixa[1].length, 1, 'uma notificação só');
  const g = caixa[1][0].corpo;
  assert.equal(g.titulo, '🚗 Accidente en la BR-101 · São José'); assert.equal(g.url, '/transito?cidade=saojose');
  assert.equal(g.texto.split('\n')[1], '· Lluvia cerca de las 13:00');
  assert.deepEqual(g.acoes.map((x) => x.url), ['/transito?cidade=saojose', '/avisos']);
  assert.equal(caixa[2][0].corpo.titulo, '🌧️ Chuva perto das 13:00');
  assert.equal(res.agrupadas, 1);
  assert.equal(recebeu(escritas, 1).envios_dia, 1, 'dois avisos juntos contam 1');
});

test('filas: compara com o normal da hora, traz o desvio livre e não repete a mesma fila', as('2026-12-29T14:12:00Z', async (agora) => {
  const iso = agora.toISOString(), rotina = via('fl-beiramar', 20, 19, { livre_min: 8, linha: [[-27.58, -48.54]] });
  const e = comVias(iso, RENDEIRAS, RIO_VERMELHO, rotina);
  assert.deepEqual(filas(e, agora).map((x) => [x.id, x.extra, x.forte]), [['fl-rendeiras', 32, true]], 'lenta todo dia neste horário não é aviso');
  const s = sub(1, { plano: false, praia: false }, { idioma: 'pt' });
  let b = banco([s]), env = envio();
  await enviarAvisos(E, b.db, e, agora, { enviar: env.enviar });
  const c = env.caixa[1][0].corpo;
  assert.equal(c.titulo, '🚗 Fila: Av. das Rendeiras, +32 min');
  assert.equal(c.texto, 'Joaquina → Lagoa: 40 min, o normal nesta hora são 8. Se for para o norte, vá por SC-406 (Rio Vermelho): 32 min, sem fila.');
  // 2 h depois, a mesma fila: já avisada
  Object.assign(s, recebeu(b.escritas, 1)); b = banco([s]); env = envio();
  const depois = new Date(+agora + 100 * 6e4);
  mock.timers.setTime(+depois);
  await enviarAvisos(E, b.db, comVias(depois.toISOString(), RENDEIRAS), depois, { enviar: env.enviar });
  assert.equal(env.caixa[1], undefined);
  // desvio também parado: não é sugerido; leitura velha não vale
  assert.doesNotMatch(saida(comVias(iso, RENDEIRAS, { ...RIO_VERMELHO, min: 60 }), { id: 'fl-rendeiras', praia: true }, {}, agora).pt, /Rio Vermelho/);
  assert.equal(filas({ corredores: { vias: [{ ...RENDEIRAS, lido_em: new Date(+agora - 65 * 6e4).toISOString() }] } }, agora).length, 0);
}));

test('ritmo do dia: fixos de manhã, na volta e na véspera; nunca menos de 3 nem mais de 6; intervalo entre avisos', async () => {
  const dias = ['2026-12-29', '2026-12-30'].map((data) => ({ data, max: 31, min: 22, prob: 20, mm: 0, uv: 12 }));
  const roda = async (avisos, vs) => {
    const s = sub(1, avisos), horas = [];
    for (let m = 6 * 60; m < 23 * 60; m += 24) {
      const agora = new Date(Date.parse('2026-12-29T00:00:00-03:00') + m * 6e4), iso = agora.toISOString();
      mock.timers.enable({ apis: ['Date'], now: +agora });
      try {
        const { db, escritas } = banco([s]), { caixa, enviar } = envio();
        await enviarAvisos(E, db, { ...comVias(iso, ...vs(Math.floor(m / 60))), clima: { temp: 28, horas: [], dias } }, agora, { enviar });
        if (caixa[1]) { horas.push([m, caixa[1][0].corpo.tag]); Object.assign(s, recebeu(escritas, 1)); }
      } finally { mock.timers.reset(); }
    }
    return horas;
  };
  const calmo = await roda({ praia: false }, () => [via('ok', 8, 8)]);
  assert.deepEqual(calmo.map(([, t]) => t), ['plano', 'volta', 'vespera']);
  assert.deepEqual((await roda({ praia: false }, () => [])).map(([, t]) => t), ['plano', 'vespera'], 'sem trânsito lido, não diz que está livre');
  // dia caótico: uma fila nova a cada hora
  const caos = await roda({}, (h) => [via(`x${h}`, 40, 10)]);
  assert.ok(caos.length >= 5 && caos.length <= 6, JSON.stringify(caos));
  for (const t of ['plano', 'volta', 'vespera']) assert.ok(caos.some((x) => x[1] === t), `${t} tem vaga reservada`);
  assert.ok(caos.every(([m]) => m >= 7 * 60 && m < 22 * 60), 'nada no silêncio');
  assert.ok(caos.slice(1).every(([m], i) => m - caos[i][0] >= 20), 'nunca um em cima do outro');
});

test('silêncio: às 23h só o INMET grave passa; o resto espera as 7h e sai se ainda valer; sem silêncio recebe na hora', async () => {
  const e = {
    avisos_inmet: [
      inmet('g', 'vermelho', '2026-12-07T22:00:00-03:00', '2026-12-08T06:00:00-03:00', 'Tempestade'),
      inmet('y', 'amarelo', '2026-12-07T22:00:00-03:00', '2026-12-08T18:00:00-03:00'),
      inmet('curto', 'amarelo', '2026-12-07T22:00:00-03:00', '2026-12-08T03:00:00-03:00', 'Vendaval'),
    ],
  };
  const subs = [sub(1), sub(2, { silencio: false })];
  let b = banco(subs), env = envio();
  await enviarAvisos(E, b.db, e, ONZE_DA_NOITE, { enviar: env.enviar });
  assert.equal(env.caixa[1].length, 1);
  assert.equal(env.caixa[1][0].corpo.tag, 'inmet-g', 'silenciosa: só o vermelho');
  assert.equal(env.caixa[2][0].corpo.texto.split('\n').length, 3, 'sem silêncio: os 3 juntos');
  assert.equal(recebeu(b.escritas, 1).envios_dia, 0, 'grave não conta no teto');
  for (const s of subs) Object.assign(s, recebeu(b.escritas, s.id));
  b = banco(subs); env = envio();
  await enviarAvisos(E, b.db, e, SETE_DA_MANHA, { enviar: env.enviar });
  assert.deepEqual(Object.keys(env.caixa), ['1'], 'quem já recebeu de noite não recebe de novo');
  assert.equal(env.caixa[1][0].corpo.tag, 'inmet-y');
});

test('teto: 6 por dia, grave fora da conta; contador zera no dia seguinte', async () => {
  const e = { avisos_inmet: [inmet('g', 'laranja', '2026-12-07T10:00:00-03:00', '2026-12-07T20:00:00-03:00', 'Tempestade')], transito: { incidentes: [inc(KOBRASOL)] } };
  const subs = [sub(1, {}, { envios_dia: 6, envios_data: '2026-12-07' }), sub(2, {}, { envios_dia: 2, envios_data: '2026-12-07' }), sub(3, {}, { envios_dia: 6, envios_data: '2026-12-06' })];
  const { db, escritas } = banco(subs), { caixa, enviar } = envio();
  await enviarAvisos(E, db, e, MEIO_DIA, { enviar });
  assert.equal(caixa[1][0].corpo.texto.includes('BR-101'), false, 'teto batido: só o grave');
  assert.ok(caixa[2][0].corpo.texto.includes('BR-101')); assert.ok(caixa[3][0].corpo.texto.includes('BR-101'), 'contador de ontem não vale hoje');
  assert.deepEqual([1, 2, 3].map((i) => recebeu(escritas, i).envios_dia), [6, 3, 1]);
});

test('chuva numa zona longe da hospedagem não é notícia; tormenta perto passa na frente', () => {
  const agora = new Date('2026-12-29T15:00:00Z'), seca = { chovendo: false, horas: [] };
  const vem = { chovendo: false, horas: [{ t: '2026-12-29T13:00:00-03:00', prob: 80, mm: 3 }] };
  const l = avisosDaRodada({ zonas: { norte: vem, sul: { ...seca, chuva_prob_3h: 10 }, leste: { ...seca, chuva_prob_3h: 60, trovoada_perto: true } } }, agora);
  const quem = (base) => escolher(l, sub(1, { base }), agora).map((a) => a.tag);
  assert.deepEqual([quem('norte'), quem('sul'), quem('leste'), quem('bombinhas')], [['chuva'], [], ['tormenta'], []]);
  assert.match(l.find((a) => a.tag === 'chuva').texto('pt'), /Sem chuva prevista: sul da Ilha\./);
});

test('aprende quando a fila alivia: só com 2+ leituras da hora', () => {
  let p = null; const v = { id: 'x', sentido: 'fixo', livre_min: 10 };
  for (const [iso, min] of [['2026-12-28T20:00:00Z', 30], ['2026-12-29T20:00:00Z', 28], ['2026-12-28T22:00:00Z', 11]]) p = aprenderPerfil(p, [{ ...v, min, lido_em: iso }], iso);
  assert.equal(alivia(p, v, 17), null, '19h só tem 1 leitura');
  p = aprenderPerfil(p, [{ ...v, min: 11, lido_em: '2026-12-29T22:00:00Z' }], '2026-12-29T22:00:00Z');
  assert.equal(alivia(p, v, 17), 19);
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
      body: JSON.stringify({ inscricao: { endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: 'p', auth: 'a' } }, avisos: { mar: false }, silencio: false, cidades: ['gcr', 'nada'], base: 'norte', favs: ['joaquina', 'joaquina', '<x>'], carro: false }),
    }));
    assert.equal(r.status, 200);
    assert.deepEqual(gravado.avisos, { plano: true, transito: true, praia: true, chuva: true, uv: true, mar: false, silencio: false, cidades: ['gcr'], base: 'norte', favs: ['joaquina'], carro: false });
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
