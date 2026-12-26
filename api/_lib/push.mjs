// Avisos no celular (Web Push) disparados pelo coletor, por REGRAS sobre o estado novo.
// Silêncio 22h–7h, teto de 4 por dia e agrupamento: regras e motivos no topo de src/dados/avisos-regras.js.
// Sem repetição: cada aviso tem uma chave guardada em estado.push_enviados (48 h). O aviso segurado pelo silêncio
// fica em estado.push_adiados (até 12 h) e sai na 1ª rodada depois das 7h SE ainda estiver na lista da rodada
// (saiu da lista = perdeu o sentido = cai).
// Cada envio tem timeout de 5 s (sem ele o web-push espera para sempre e uma inscrição que não responde travava a
// rodada inteira do coletor). Erro que não é 404/410 soma em `falhas`; com 5, a inscrição para de receber.
//
// Onde mora cada preferência da inscrição (decisão de 08/12/2026, para funcionar SEM migration nova):
// · tipos, cidades do trânsito e silêncio → DENTRO do JSON `avisos` que já existe em push_inscricoes:
//   { chuva, uv, transito, mar, silencio: true|false, cidades: ['saojose', …] } (sem `cidades` = a Grande Florianópolis).
// · contador do teto → colunas envios_dia/envios_data (supabase/migrations/008_avisos_teto.sql). Enquanto a migration
//   não for aplicada, o teto vale pela rodada inteira: estado.push_dia conta as rodadas do dia que entregaram aviso
//   não grave, que é o máximo que qualquer pessoa pode ter recebido (ninguém passa de 4; quem filtra pode receber menos).
import webpush from 'web-push';
import { emSilencio, INMET_GRAVE, TETO_DIA, cidadeDoPonto, nomeDeCidade, cidadesValidas, cidadeInteressa, ROTA, rotaTransito } from '../../src/dados/avisos-regras.js';

const L3 = (es, pt, en) => ({ es, pt, en });
const T = {
  inmet: L3('Alerta {n} del INMET: {e}', 'Alerta {n} do INMET: {e}', 'INMET {n} alert: {e}'),
  inmetTxt: L3('En la Gran Florianópolis, {q}. {c}', 'Na Grande Florianópolis, {q}. {c}', 'In Greater Florianópolis, {q}. {c}'),
  chuva: L3('Lluvia cerca de las {h}', 'Chuva perto das {h}', 'Rain around {h}'),
  chuvaTxt: L3('{p}% de probabilidad en {z}, {q} aprox. Buen momento para un plan bajo techo.',
    '{p}% de chance em {z}, {q} aprox. Bom momento para um programa coberto.',
    '{p}% chance in {z}, {q} approx. Good time for an indoor plan.'),
  uv: L3('UV extremo hoy de {a} a {b}', 'UV extremo hoje das {a} às {b}', 'Extreme UV today, {a} to {b}'),
  uvTxt: L3('Índice {n} en la Gran Florianópolis. Buscá sombra en ese horario, usá protector y renovalo cada 2 horas.',
    'Índice {n} na Grande Florianópolis. Procure sombra nesse horário, use protetor e renove a cada 2 horas.',
    'Index {n} in Greater Florianópolis. Seek shade in those hours, wear sunscreen and reapply every 2 hours.'),
  inc: L3('{t} en la {v}{c}', '{t} na {v}{c}', '{t} on {v}{c}'),
  incTxt: L3('Cerca de {d}{a}. {f}Si vas para ese lado, mirá el mapa y buscá otra ruta.',
    'Perto de {d}{a}. {f}Se for para lá, veja o mapa e procure outro caminho.',
    'Near {d}{a}. {f}If you are heading that way, check the map and take another route.'),
  incAtraso: L3(' (+{n} min de demora)', ' (+{n} min de atraso)', ' (+{n} min delay)'),
  incFim: L3('Previsto {q}. ', 'Previsão: {q}. ', 'Expected {q}. '),
  mar: L3('Mar agitado: olas de {o} m', 'Mar agitado: ondas de {o} m', 'Rough sea: {o} m waves'),
  marTxt: L3('Hoy en las playas de mar abierto del {r} de la Isla. Preferí playas de bahía y bañate frente al guardavidas.',
    'Hoje nas praias de mar aberto do {r} da Ilha. Prefira praias de baía e entre na água em frente ao guarda-vidas.',
    'Today on open-sea beaches in the {r} of the Island. Pick bay beaches and swim in front of a lifeguard.'),
  grupo: L3('{n} avisos nuevos', '{n} novos avisos', '{n} new alerts'),
  teste: L3('Prueba de SC Explorer', 'Teste do SC Explorer', 'SC Explorer test'),
  testeTxt: L3('Si ves esto, los avisos llegan bien a este celular.', 'Se você está vendo isto, os avisos chegam bem neste celular.', 'If you can see this, alerts reach this phone just fine.'),
};
// Conselho do alerta do INMET por grupo de evento (o que fazer, sem alarme)
const CONSELHO = {
  chuva: L3('Evitá calles que se inundan y dejá la playa para otro momento.', 'Evite ruas que alagam e deixe a praia para outro momento.', 'Avoid streets that flood and save the beach for later.'),
  mar: L3('No entres al mar y alejate de los costones.', 'Não entre no mar e fique longe dos costões.', 'Stay out of the sea and away from rocky shores.'),
  calor: L3('Tomá agua seguido y evitá el sol del mediodía.', 'Beba água com frequência e evite o sol do meio-dia.', 'Drink water often and avoid the midday sun.'),
  frio: L3('Llevá abrigo si salís de noche.', 'Leve um agasalho se sair à noite.', 'Bring a jacket if you go out at night.'),
};
// Botões da notificação (Android e computador; o iPhone ignora e abre a url principal)
const ACAO = {
  horas: L3('Ver hora a hora', 'Ver hora a hora', 'See hourly'),
  plano: L3('Plan bajo techo', 'Programa coberto', 'Indoor plan'),
  mapa: L3('Ver mapa', 'Ver mapa', 'See map'),
  incidentes: L3('Ver incidentes', 'Ver incidentes', 'See incidents'),
  mar: L3('Ver el mar', 'Ver o mar', 'See the sea'),
  clima: L3('Ver clima', 'Ver clima', 'See weather'),
  avisos: L3('Ver avisos', 'Ver avisos', 'See alerts'),
};
const QUANDO = { // [hoje, amanhã, outro dia]
  ate: { es: ['hasta las {h}', 'hasta mañana a las {h}', 'hasta el {d} a las {h}'], pt: ['até as {h}', 'até amanhã às {h}', 'até {d} às {h}'], en: ['until {h}', 'until {h} tomorrow', 'until {h} on {d}'] },
  desde: { es: ['desde las {h}', 'desde mañana a las {h}', 'desde el {d} a las {h}'], pt: ['a partir das {h}', 'a partir de amanhã às {h}', 'a partir de {d} às {h}'], en: ['from {h}', 'from {h} tomorrow', 'from {h} on {d}'] },
};
const TIPO_INC = { acidente: L3('Accidente', 'Acidente', 'Accident'), fechada: L3('Vía cerrada', 'Via fechada', 'Road closed') };
const NIVEL = { amarelo: L3('amarilla', 'amarelo', 'yellow'), laranja: L3('naranja', 'laranja', 'orange'), vermelho: L3('roja', 'vermelho', 'red') };
const REGIAO_MAR = { norte: L3('Norte', 'Norte', 'north'), leste: L3('Este', 'Leste', 'east'), sul: L3('Sur', 'Sul', 'south') };
const E_Y = L3(' y ', ' e ', ' and ');
// Nome do evento do INMET (vem em português) nos 3 idiomas. Cópia de src/motor/avisos.js (EVENTOS_INMET): mudou lá, mude aqui.
const EVENTOS_INMET = {
  'Tempestade': ['Tormenta', 'Tempestade', 'Storm'], 'Chuvas Intensas': ['Lluvias intensas', 'Chuvas intensas', 'Heavy rain'],
  'Acumulado de Chuva': ['Lluvia acumulada', 'Acumulado de chuva', 'Heavy rainfall'], 'Vendaval': ['Vendaval', 'Vendaval', 'Gale'],
  'Ventos Costeiros': ['Vientos costeros', 'Ventos costeiros', 'Coastal winds'], 'Onda de Calor': ['Ola de calor', 'Onda de calor', 'Heat wave'],
  'Baixa Umidade': ['Baja humedad', 'Baixa umidade', 'Low humidity'], 'Declínio de Temperatura': ['Descenso de temperatura', 'Declínio de temperatura', 'Temperature drop'],
  'Ressaca': ['Resaca (mar de fondo)', 'Ressaca', 'Storm surge'], 'Granizo': ['Granizo', 'Granizo', 'Hail'],
};
// grupo do evento → conselho, botão e o tipo de aviso que a pessoa liga/desliga (igual a CAT_INMET do app)
const GRUPO_INMET = (ev) => (/Vent|Vendaval|Ressaca/.test(ev) ? 'mar' : /Calor|Umidade/.test(ev) ? 'calor' : /Temperatura/.test(ev) ? 'frio' : 'chuva');
const TIPO_GRUPO = { chuva: 'chuva', frio: 'chuva', mar: 'mar', calor: 'uv' };
const ACAO_GRUPO = { chuva: 'horas', frio: 'horas', mar: 'mar', calor: 'clima' };
const IDX = { es: 0, pt: 1, en: 2 };
export const eventoInmet = (ev, l) => EVENTOS_INMET[ev]?.[IDX[l] ?? 0] || ev;
const f = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const lg = (o, l) => o[l] || o.es;
// hora de Brasília: "18:30" (es/pt) ou "6:30 pm" (en), igual ao app (src/i18n.js hora())
export function horaLocal(iso, l = 'es') {
  const hm = new Date(new Date(iso).getTime() - 3 * 36e5).toISOString().slice(11, 16);
  if (l !== 'en') return hm;
  const h = +hm.slice(0, 2);
  return `${h % 12 || 12}:${hm.slice(3)} ${h < 12 ? 'am' : 'pm'}`;
}
const hEn = (h, l) => (l === 'en' ? `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}` : `${h}h`);
// data e hora de Brasília (sem horário de verão desde 2019: UTC−3 fixo)
const local = (d) => { const x = new Date(new Date(d).getTime() - 3 * 36e5); return { data: x.toISOString().slice(0, 10), h: x.getUTCHours() }; };
// "hasta las 18:30" · "hasta mañana a las 9:00" · "hasta el 12/12 a las 9:00"
function quando(forma, iso, agora, l) {
  const d = local(iso).data, hoje = local(agora).data, amanha = local(new Date(agora).getTime() + 864e5).data;
  const i = d === hoje ? 0 : d === amanha ? 1 : 2;
  const dd = l === 'en' ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date(iso)) : `${d.slice(8, 10)}/${d.slice(5, 7)}`;
  return f(QUANDO[forma][l][i], { h: horaLocal(iso, l), d: dd });
}
const acao = (k, url) => ({ acao: k, titulo: ACAO[k], url });

const GRANDE = L3('la Gran Florianópolis', 'toda a Grande Florianópolis', 'all of Greater Florianópolis');
const ZONA = {
  norte: L3('el norte de la Isla', 'norte da Ilha', 'the north of the Island'), centro: L3('el Centro', 'Centro', 'downtown'), leste: L3('el este y la Lagoa', 'leste e Lagoa', 'the east and Lagoa'),
  sul: L3('el sur de la Isla', 'sul da Ilha', 'the south of the Island'), continente: L3('São José', 'São José', 'São José'), palhoca: L3('Palhoça', 'Palhoça', 'Palhoça'), gcr: L3('Gob. Celso Ramos', 'Gov. Celso Ramos', 'Gov. Celso Ramos'),
  tijucas: L3('Tijucas', 'Tijucas', 'Tijucas'), portobelo: L3('Porto Belo', 'Porto Belo', 'Porto Belo'), bombinhas: L3('Bombinhas', 'Bombinhas', 'Bombinhas'),
};
const GRUPOS_CHUVA = [{ zonas: ['norte', 'centro', 'leste', 'sul', 'continente', 'palhoca', 'gcr'] }, ...['tijucas', 'portobelo', 'bombinhas'].map((k) => ({ zonas: [k], cidade: k }))];
// Chuva a caminho naquela zona: seca agora e uma das 2 próximas horas com 70%+ (média das duas fontes) e 1 mm+. → { t, prob, ate } ou null
function chuvaChegando(z, agora) {
  if (!z || z.chovendo) return null;
  const horas = (z.horas || []).filter((x) => new Date(x.t) > agora);
  const i = horas.slice(0, 2).findIndex((x) => x.prob >= 70 && x.mm >= 1);
  if (i < 0) return null;
  let fim = i; while (fim + 1 < horas.length && fim - i < 5 && horas[fim + 1].prob >= 60) fim++;
  return { t: horas[i].t, prob: horas[i].prob, ate: new Date(new Date(horas[fim].t).getTime() + 36e5).toISOString() };
}
// Lista os avisos que valem AGORA (cada um com chave única). Quem decide quem recebe é enviarAvisos().
// Campos: chave, tipo (chuva|uv|transito|mar: o interruptor da pessoa), grave (INMET laranja/vermelho), cidade (slug,
// só trânsito), url, tag, ts (hora do dado), expira, emoji (no máximo 1, só no título), titulo(l), texto(l), acoes.
export function avisosDaRodada(e, agora = new Date()) {
  const out = [];
  const { data, h } = local(agora);
  const ts = Date.parse(e.atualizado) || new Date(agora).getTime();
  for (const a of e.avisos_inmet || []) {
    if (new Date(a.inicio) > new Date(agora.getTime() + 6 * 36e5)) continue; // só o que começa nas próximas 6 h
    if (new Date(a.fim) <= agora) continue; // alerta acabado perdeu o sentido
    const g = GRUPO_INMET(a.evento), grave = INMET_GRAVE.has(a.nivel), comecou = new Date(a.inicio) <= agora;
    out.push({
      chave: `inmet:${a.id}`, tipo: TIPO_GRUPO[g], grave, url: ROTA.avisos, tag: `inmet-${a.id}`, ts, expira: a.fim, emoji: grave ? '⚠️' : '',
      titulo: (l) => f(T.inmet[l], { n: NIVEL[a.nivel]?.[l] || a.nivel, e: eventoInmet(a.evento, l) }),
      texto: (l) => f(T.inmetTxt[l], { q: `${comecou ? '' : `${quando('desde', a.inicio, agora, l)} `}${quando('ate', a.fim, agora, l)}`, c: CONSELHO[g][l] }),
      acoes: [acao(ACAO_GRUPO[g], ROTA.horas)],
    });
  }
  // Chuva por zona (26/12/2026): diz ONDE. A Grande Florianópolis é um aviso só; o litoral norte, um por cidade (só para quem escolhe).
  for (const g of GRUPOS_CHUVA) {
    // sem horas por zona (leitura que falhou): a Grande Florianópolis usa a previsão geral
    const semZonas = !g.cidade && !g.zonas.some((k) => e.zonas?.[k]?.horas);
    const geral = semZonas && chuvaChegando({ chovendo: ['chuva', 'tormenta'].includes(e.clima?.cond), horas: e.clima?.horas }, agora);
    const achou = semZonas ? (geral ? [[null, geral]] : []) : g.zonas.map((k) => [k, chuvaChegando(e.zonas?.[k], agora)]).filter(([, x]) => x);
    if (!achou.length) continue;
    const todas = semZonas || (achou.length === g.zonas.length && achou.length > 3);
    const prox = achou.reduce((a, [, x]) => (x.t < a.t ? x : a), achou[0][1]), prob = Math.max(...achou.map(([, x]) => x.prob));
    const ate = achou.reduce((a, [, x]) => (x.ate > a ? x.ate : a), '');
    const onde = (l) => (todas ? GRANDE[l] : achou.map(([k]) => ZONA[k][l]).join(', '));
    out.push({
      chave: `chuva:${data}:${Math.floor(h / 6)}${g.cidade ? `:${g.cidade}` : ''}`, tipo: 'chuva', grave: false, ...(g.cidade ? { cidade: g.cidade } : {}), url: ROTA.horas, tag: 'chuva', ts, expira: ate, emoji: '🌧️',
      titulo: (l) => f(T.chuva[l], { h: horaLocal(prox.t, l) }),
      texto: (l) => f(T.chuvaTxt[l], { p: prob, z: onde(l), q: quando('ate', ate, agora, l) }),
      acoes: [acao('horas', ROTA.horas), acao('plano', ROTA.planoChuva)],
    });
  }
  const c = e.clima;
  if (c?.uv_max_hoje >= 11 && h >= 8 && h <= 11 && c.pico_uv) {
    out.push({
      chave: `uv:${data}`, tipo: 'uv', grave: false, url: ROTA.horas, tag: 'uv', ts, expira: `${data}T${String(c.pico_uv[1]).padStart(2, '0')}:00:00-03:00`, emoji: '☀️',
      titulo: (l) => f(T.uv[l], { a: hEn(c.pico_uv[0], l), b: hEn(c.pico_uv[1], l) }),
      texto: (l) => f(T.uvTxt[l], { n: c.uv_max_hoje }), acoes: [],
    });
  }
  for (const i of e.transito?.incidentes || []) {
    // só o que pesa: acidente com 10+ min de atraso ou fechamento de 500 m+ numa rodovia; uma vez por via e tipo por dia
    if (!(i.tipo === 'acidente' || i.tipo === 'fechada') || !i.vias?.length || (i.tipo === 'acidente' && i.atraso_min < 10) || (i.tipo === 'fechada' && i.km < 0.5)) continue;
    const v = i.vias.join('/');
    if (out.some((x) => x.chave === `inc:${data}:${i.tipo}:${v}`)) continue;
    const cid = cidadeDoPonto(i.ponto, e), nome = nomeDeCidade(cid);
    const fim = i.fim && new Date(i.fim) > agora && new Date(i.fim) - agora < 2 * 864e5 ? i.fim : null;
    out.push({
      chave: `inc:${data}:${i.tipo}:${v}`, tipo: 'transito', grave: false, cidade: cid, url: rotaTransito(cid), tag: `inc-${v}`, ts, expira: fim, emoji: '🚗',
      titulo: (l) => f(T.inc[l], { t: TIPO_INC[i.tipo][l], v, c: nome ? ` · ${nome}` : '' }),
      texto: (l) => f(T.incTxt[l], {
        d: (i.de || '').split(' / ')[0] || v, a: i.atraso_min > 0 ? f(T.incAtraso[l], { n: i.atraso_min }) : '',
        f: fim ? f(T.incFim[l], { q: quando('ate', fim, agora, l) }) : '',
      }),
      acoes: [acao('mapa', rotaTransito(cid)), acao('incidentes', rotaTransito(cid, 'incidentes'))],
    });
  }
  const regs = ['norte', 'leste', 'sul'].filter((k) => (e.mar?.regioes?.[k]?.onda_m || 0) >= 2);
  const om = Math.max(0, ...['norte', 'leste', 'sul'].map((k) => e.mar?.regioes?.[k]?.onda_m || 0));
  if (om >= 2 && h >= 7 && h <= 16) {
    out.push({
      chave: `mar:${data}`, tipo: 'mar', grave: false, url: ROTA.horas, tag: 'mar', ts, expira: `${data}T19:00:00-03:00`, emoji: '🌊',
      titulo: (l) => f(T.mar[l], { o: String(om).replace('.', l === 'en' ? '.' : ',') }),
      texto: (l) => f(T.marTxt[l], { r: regs.map((k) => REGIAO_MAR[k][l]).join(E_Y[l]) }),
      acoes: [acao('mar', ROTA.horas)],
    });
  }
  return out.filter((a) => !a.expira || new Date(a.expira) > agora);
}

// O que vai no push (o service worker lê: public/sw.js). 1 aviso = ele mesmo; 2 ou mais = UMA notificação com a lista.
export function corpoNotificacao(lista, l = 'es') {
  const acoes = (a) => (a.acoes || []).map((x) => ({ action: x.acao, title: lg(x.titulo, l), url: x.url }));
  if (lista.length === 1) {
    const [a] = lista;
    return { titulo: `${a.emoji ? `${a.emoji} ` : ''}${a.titulo(l)}`, texto: a.texto(l), url: a.url, tag: a.tag, ts: a.ts, idioma: l, acoes: acoes(a) };
  }
  const grave = lista.some((a) => a.grave);
  return {
    titulo: `${grave ? '⚠️ ' : ''}${f(T.grupo[l], { n: lista.length })}`, texto: lista.map((a) => `· ${a.titulo(l)}`).join('\n'),
    url: ROTA.avisos, tag: 'grupo', ts: Math.max(...lista.map((a) => a.ts || 0)) || Date.now(), idioma: l, acoes: [{ action: 'avisos', title: ACAO.avisos[l], url: ROTA.avisos }],
  };
}
// Notificação de teste (api/avisos-teste.mjs)
export const corpoTeste = (l = 'es') => ({ titulo: T.teste[l] || T.teste.es, texto: T.testeTxt[l] || T.testeTxt.es, url: ROTA.avisos, tag: 'teste', ts: Date.now(), idioma: l, acoes: [] });

export const TIMEOUT_PUSH_MS = 5000;
export const assinarVapid = (E) => webpush.setVapidDetails((E.VAPID_SUBJECT || '').trim() || 'https://app.scexplorer.online', E.VAPID_PUBLIC_KEY, E.VAPID_PRIVATE_KEY);
const CAMPOS = 'id,endpoint,p256dh,auth,idioma,avisos,falhas';

// Envia os avisos novos (e os adiados pelo silêncio, depois das 7h) para cada inscrição conforme as escolhas dela.
// Devolve as chaves enviadas, as adiadas e o contador do dia (o coletor guarda os três no estado).
// `enviar` existe para o teste (padrão: web-push).
export async function enviarAvisos(E, db, estado, anterior, agora = new Date(), { enviar = (s, corpo, op) => webpush.sendNotification(s, corpo, op) } = {}) {
  const recente = (t, horas) => agora - new Date(t) < horas * 36e5;
  const enviados = Object.fromEntries(Object.entries(anterior?.push_enviados || {}).filter(([, t]) => recente(t, 48)));
  const lista = E.VAPID_PUBLIC_KEY && E.VAPID_PRIVATE_KEY && db ? avisosDaRodada(estado, agora) : [];
  const naLista = new Set(lista.map((a) => a.chave));
  // adiado que saiu da lista da rodada perdeu o sentido (chuva passou, acidente liberado, alerta acabou): cai
  const adiados = Object.fromEntries(Object.entries(anterior?.push_adiados || {}).filter(([k, t]) => recente(t, 12) && naLista.has(k)));
  const { data: hoje, h } = local(agora);
  const dia = anterior?.push_dia?.data === hoje ? { data: hoje, n: anterior.push_dia.n || 0 } : { data: hoje, n: 0 };
  const silencio = emSilencio(h);
  const res = { novos: 0, entregas: 0, removidas: 0, falhas: 0, adiados: 0, agrupadas: 0, teto: 0 };
  const saida = (extra) => ({ enviados, adiados, dia, res: { ...res, ...extra } });
  if (!E.VAPID_PUBLIC_KEY || !E.VAPID_PRIVATE_KEY || !db) return saida({ pulado: 'sem VAPID ou banco' });
  // grave primeiro; no máximo 3 novos por rodada
  const novos = lista.filter((a) => !enviados[a.chave]).sort((a, b) => b.grave - a.grave).slice(0, 3);
  const pendentes = silencio ? [] : lista.filter((a) => adiados[a.chave] && enviados[a.chave]);
  if (!novos.length && !pendentes.length) return saida();
  assinarVapid(E);
  // contador por pessoa só com as colunas da migration 008; sem elas, teto pela rodada (dia.n)
  let porPessoa = true, subs;
  try { subs = await db(`push_inscricoes?select=${CAMPOS},envios_dia,envios_data&falhas=lt.5&limit=5000`); }
  catch (err) {
    if (!/envios_d|42703|PGRST/.test(String(err?.message))) throw err;
    porPessoa = false; subs = await db(`push_inscricoes?select=${CAMPOS}&falhas=lt.5&limit=5000`);
  }
  subs = subs || [];
  const quer = (s, a) => {
    const p = s.avisos || {};
    if (!a.grave && p[a.tipo] === false) return false; // grave do INMET passa mesmo com o tipo desligado
    if (a.tipo === 'transito' || (a.tipo === 'chuva' && a.cidade)) { if (!cidadeInteressa(cidadesValidas(p.cidades), a.cidade)) return false; }
    return true;
  };
  const silenciosa = (s) => s.avisos?.silencio !== false; // padrão: silêncio ligado
  const jaHoje = (s) => (porPessoa ? (s.envios_data === hoje ? s.envios_dia || 0 : 0) : dia.n);
  const plano = [];
  for (const s of subs) {
    let l = novos.filter((a) => quer(s, a));
    if (silencio && silenciosa(s)) l = l.filter((a) => a.grave);
    else if (silenciosa(s)) l = [...l, ...pendentes.filter((a) => quer(s, a))];
    if (jaHoje(s) >= TETO_DIA && l.some((a) => !a.grave)) { l = l.filter((a) => a.grave); res.teto++; }
    if (l.length) plano.push([s, l]);
  }
  for (const a of novos) {
    enviados[a.chave] = agora.toISOString(); res.novos++;
    if (silencio && !a.grave) { adiados[a.chave] = agora.toISOString(); res.adiados++; }
  }
  for (const a of pendentes) delete adiados[a.chave];
  const remover = new Set(), entregues = new Map(), erros = new Map(); // id → { s, conta } · id → falhas atuais
  for (let i = 0; i < plano.length; i += 50) {
    await Promise.allSettled(plano.slice(i, i + 50).map(async ([s, l]) => {
      const idioma = ['es', 'pt', 'en'].includes(s.idioma) ? s.idioma : 'es';
      const urgente = l.some((a) => a.grave || a.tipo === 'transito' || a.tipo === 'chuva');
      try {
        await enviar({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(corpoNotificacao(l, idioma)),
          { TTL: 3 * 3600, timeout: TIMEOUT_PUSH_MS, urgency: urgente ? 'high' : 'normal' });
        res.entregas++; if (l.length > 1) res.agrupadas++;
        entregues.set(s.id, { s, conta: l.some((a) => !a.grave) });
      } catch (err) {
        if ([404, 410].includes(err?.statusCode)) remover.add(s.id);
        else erros.set(s.id, s.falhas || 0);
      }
    }));
  }
  if (remover.size) { await db(`push_inscricoes?id=in.(${[...remover].join(',')})`, { method: 'DELETE', prefer: 'return=minimal' }).catch(() => {}); res.removidas = remover.size; }
  // entregue → zera as falhas, marca o último envio e (com a migration 008) soma no contador do dia
  const grupos = new Map(); // novo contador → ids
  for (const [id, { s, conta }] of entregues) {
    const n = porPessoa ? Math.min(32767, jaHoje(s) + (conta ? 1 : 0)) : -1;
    grupos.set(n, [...(grupos.get(n) || []), id]);
  }
  for (const [n, ids] of grupos) {
    const body = { falhas: 0, ultimo_envio: agora.toISOString(), ...(n >= 0 ? { envios_dia: n, envios_data: hoje } : {}) };
    for (let i = 0; i < ids.length; i += 200) await db(`push_inscricoes?id=in.(${ids.slice(i, i + 200).join(',')})`, { method: 'PATCH', body, prefer: 'return=minimal' }).catch(() => {});
  }
  if ([...entregues.values()].some((x) => x.conta)) dia.n++;
  // erro de rede/timeout/5xx → falhas + 1 (uma vez por rodada); com 5 a inscrição sai do filtro falhas=lt.5
  const lista2 = [...erros].filter(([id]) => !remover.has(id)).slice(0, 200);
  res.falhas = lista2.length;
  await Promise.allSettled(lista2.map(([id, n]) => db(`push_inscricoes?id=eq.${id}`, { method: 'PATCH', body: { falhas: Math.min(32767, n + 1) }, prefer: 'return=minimal' })));
  return saida(porPessoa ? undefined : { teto_modo: 'rodada' });
}
