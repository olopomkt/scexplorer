// Avisos no celular (Web Push) disparados pelo coletor. O que está acontecendo sai de avisosDaRodada (igual para todos:
// INMET, chuva, UV, mar, acidentes) e de avisosPessoais (pela hospedagem, cidades e praias favoritas da pessoa: filas
// com a saída pronta, praia enchendo e os 3 avisos fixos do dia). Ritmo, teto e silêncio: src/dados/avisos-regras.js.
// Sem repetição POR PESSOA: push_inscricoes.enviados guarda { chave: hora } de 48 h (migration 015). Quem estava no
// silêncio ou no teto não perde o aviso: na rodada seguinte ele é avaliado de novo e só sai se ainda valer.
// Cada envio tem timeout de 5 s (uma inscrição que não responde travava a rodada). Erro que não é 404/410 soma em
// `falhas`; com 5, a inscrição para de receber.
// Preferências no JSON `avisos` da inscrição: { plano, transito, praia, chuva, uv, mar, silencio, cidades?, base?, favs?, carro? }.
import webpush from 'web-push';
import { emSilencio, INMET_GRAVE, TETO_DIA, tetoDaHora, ROTINA, ESPERA_MIN, cidadeDoPonto, nomeDeCidade, cidadeInteressa, ROTA, rotaTransito } from '../../src/dados/avisos-regras.js';
import { L3, filasDe, saida, praiasBoas, praiasCheias, cidadesDe, desvioDaPlaca, nomeEm, horaTxt } from '../../src/motor/situacoes.js';
import { curvaDoDia } from '../../src/motor/lotacao.js';
import { PRAIAS, LITORAL_NORTE } from '../../src/conteudo/lugares.js';
import { noEntorno } from '../../src/motor/decisor.js';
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
  incFila: L3('Cerca de {d}{a}. {f}{s}', 'Perto de {d}{a}. {f}{s}', 'Near {d}{a}. {f}{s}'),
  seco: L3(' Sin lluvia prevista: {z}.', ' Sem chuva prevista: {z}.', ' No rain expected: {z}.'),
  torm: L3('Tormenta cerca: salí del agua', 'Tempestade por perto: saia da água', 'Storm nearby: get out of the water'),
  tormTxt: L3('Hay rayos o tormenta cerca de {z}. Dejá la arena y esperá en un lugar cerrado o en el auto.', 'Há raios ou tempestade perto de {z}. Saia da areia e espere num lugar fechado ou no carro.', 'Lightning or storm near {z}. Leave the sand and wait indoors or in the car.'),
  medusa: L3('Aguas vivas en {p}', 'Água-viva em {p}', 'Jellyfish at {p}'),
  medusaTxt: L3('{n} personas lo avisaron en las últimas 3 h. Preguntá al guardavidas antes de entrar.', '{n} pessoas avisaram nas últimas 3 h. Pergunte ao guarda-vidas antes de entrar.', '{n} people reported it in the last 3 h. Ask the lifeguard before going in.'),
  fila: L3('Fila: {v}, +{n} min', 'Fila: {v}, +{n} min', 'Queue: {v}, +{n} min'),
  trecho: L3('{t}{m} min, lo normal a esta hora son {u}{x}.', '{t}{m} min, o normal nesta hora são {u}{x}.', '{t}{m} min, usually {u} at this time{x}.'),
  trechoInc: L3('{t}tránsito detenido.', '{t}trânsito parado.', '{t}traffic at a standstill.'),
  sobe: L3(' y sigue creciendo', ' e continua crescendo', ' and still growing'),
  tambem: L3('También: {l}.', 'Também: {l}.', 'Also: {l}.'),
  cheia: L3('{p}: casi llena', '{p}: quase cheia', '{p}: almost full'),
  cheias: L3('{p}: casi llenas', '{p}: quase cheias', '{p}: almost full'),
  cheiaTxt: L3('Según nuestra estimación. Mejor ahora: {b}, con menos gente y acceso sin fila.', 'Pela nossa estimativa. Melhor agora: {b}, com menos gente e acesso sem fila.', 'By our estimate. Better now: {b}, less crowded and no queue to get there.'),
  plano: L3('Tu plan de hoy: {p}', 'Seu plano de hoje: {p}', 'Your plan for today: {p}'),
  planoSem: L3('Hoy: hasta {m}°, lluvia {q}%', 'Hoje: até {m}°, chuva {q}%', 'Today: up to {m}°, {q}% rain'),
  planoChuva: L3('Día de lluvia: tu plan bajo techo', 'Dia de chuva: seu programa coberto', 'Rainy day: your indoor plan'),
  planoTxt: L3('Hasta {m}°, lluvia {q}%.', 'Até {m}°, chuva {q}%.', 'Up to {m}°, {q}% rain.'),
  planoOutra: L3(' Otra opción con menos gente: {p}.', ' Outra opção com menos gente: {p}.', ' Another less crowded option: {p}.'),
  planoEnche: L3(' {p} se llena cerca de las {h} (estimación).', ' {p} enche perto das {h} (estimativa).', ' {p} fills up around {h} (estimate).'),
  planoTeto: L3('Museos, mercados y cafés listos en la app.', 'Museus, mercados e cafés prontos no app.', 'Museums, markets and cafés ready in the app.'),
  filasAgora: L3(' Fila ahora: {l}.', ' Fila agora: {l}.', ' Queues now: {l}.'),
  volta: L3('Vuelta con fila: {v}, +{n} min', 'Volta com fila: {v}, +{n} min', 'Way back, queue: {v}, +{n} min'),
  voltaOk: L3('Buen momento para volver de la playa', 'Boa hora para voltar da praia', 'Good time to head back from the beach'),
  voltaOkTxt: L3('Sin filas fuertes en tus caminos ahora. Al final de la tarde suelen cargarse.', 'Sem filas fortes nos seus caminhos agora. No fim da tarde eles costumam carregar.', 'No heavy queues on your routes now. They usually get busy in the late afternoon.'),
  vespera: L3('Mañana: hasta {m}°, lluvia {q}%', 'Amanhã: até {m}°, chuva {q}%', 'Tomorrow: up to {m}°, {q}% rain'),
  vesperaSol: L3('Para la playa, salí temprano: {p} se llena cerca de las {h} (estimación).', 'Para a praia, saia cedo: {p} enche perto das {h} (estimativa).', 'For the beach, leave early: {p} fills up around {h} (estimate).'),
  vesperaLeve: L3('Mirá en la app qué playa te conviene y el tránsito antes de salir.', 'Veja no app qual praia vale a pena e o trânsito antes de sair.', 'Check the app for the best beach and traffic before you leave.'),
  vesperaChuva: L3('Ya tenés un plan bajo techo listo en la app.', 'Já tem um programa coberto pronto no app.', 'An indoor plan is ready in the app.'),
  uvAlto: L3(' UV {n}: llevá protector.', ' UV {n}: leve protetor.', ' UV {n}: bring sunscreen.'),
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
  agora: L3('Adónde ir', 'Para onde ir', 'Where to go'),
  praias: L3('Ver playas', 'Ver praias', 'See beaches'),
};
const QUANDO = { // [hoje, amanhã, outro dia]
  ate: { es: ['hasta las {h}', 'hasta mañana a las {h}', 'hasta el {d} a las {h}'], pt: ['até as {h}', 'até amanhã às {h}', 'até {d} às {h}'], en: ['until {h}', 'until {h} tomorrow', 'until {h} on {d}'] },
  desde: { es: ['desde las {h}', 'desde mañana a las {h}', 'desde el {d} a las {h}'], pt: ['a partir das {h}', 'a partir de amanhã às {h}', 'a partir de {d} às {h}'], en: ['from {h}', 'from {h} tomorrow', 'from {h} on {d}'] },
};
const TIPO_INC = { acidente: L3('Accidente', 'Acidente', 'Accident'), fechada: L3('Vía cerrada', 'Via fechada', 'Road closed'), alagamento: L3('Calle inundada', 'Rua alagada', 'Flooded road') };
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
    // para onde fugir da chuva: zonas de praia secas agora e nas próximas 3 h
    const secas = g.cidade || todas ? [] : ['norte', 'leste', 'sul', 'gcr', 'palhoca'].filter((k) => !achou.some(([a]) => a === k) && e.zonas?.[k]?.chovendo === false && (e.zonas[k].chuva_prob_3h ?? 100) <= 30).slice(0, 2);
    out.push({
      chave: `chuva:${data}:${Math.floor(h / 6)}${g.cidade ? `:${g.cidade}` : ''}`, tipo: 'chuva', prio: 60, zonas: todas ? null : achou.map(([k]) => k), grave: false, ...(g.cidade ? { cidade: g.cidade } : {}), url: ROTA.horas, tag: 'chuva', ts, expira: ate, emoji: '🌧️',
      titulo: (l) => f(T.chuva[l], { h: horaLocal(prox.t, l) }),
      texto: (l) => f(T.chuvaTxt[l], { p: prob, z: onde(l), q: quando('ate', ate, agora, l) }) + (secas.length ? f(T.seco[l], { z: secas.map((k) => ZONA[k][l]).join(', ') }) : ''),
      acoes: [acao('horas', ROTA.horas), acao('plano', ROTA.planoChuva)],
    });
  }
  // Tormenta perto (raios medidos pelo METAR ou pelas fontes) em zona de praia, de dia: urgente
  if (h >= 7 && h < 20) for (const k of ['norte', 'leste', 'sul', 'palhoca', 'gcr', 'portobelo', 'bombinhas']) {
    const z = e.zonas?.[k];
    if (!z || !(z.trovoada_perto || (z.chovendo && z.cond === 'tormenta'))) continue;
    const cidade = ['portobelo', 'bombinhas'].includes(k) ? k : null;
    const ja = out.find((x) => x.torm && x.cidade === (cidade || undefined));
    if (ja && !cidade) { ja.zonas.push(k); continue; }
    const a = { chave: `torm:${data}:${Math.floor(h / 4)}${cidade ? `:${cidade}` : ''}`, torm: true, tipo: 'chuva', prio: 90, urgente: true, zonas: [k], grave: false, ...(cidade ? { cidade } : {}), url: ROTA.horas, tag: 'tormenta', ts, expira: null, emoji: '⛈️', acoes: [acao('horas', ROTA.horas), acao('plano', ROTA.planoChuva)] };
    a.titulo = (l) => T.torm[l]; a.texto = (l) => f(T.tormTxt[l], { z: a.zonas.map((x) => ZONA[x][l]).join(', ') });
    out.push(a);
  }
  const c = e.clima;
  if (c?.uv_max_hoje >= 11 && h >= 8 && h <= 11 && c.pico_uv) {
    out.push({
      chave: `uv:${data}`, tipo: 'uv', prio: 30, grave: false, url: ROTA.horas, tag: 'uv', ts, expira: `${data}T${String(c.pico_uv[1]).padStart(2, '0')}:00:00-03:00`, emoji: '☀️',
      titulo: (l) => f(T.uv[l], { a: hEn(c.pico_uv[0], l), b: hEn(c.pico_uv[1], l) }),
      texto: (l) => f(T.uvTxt[l], { n: c.uv_max_hoje }), acoes: [],
    });
  }
  for (const i of e.transito?.incidentes || []) {
    // só o que pesa: acidente com 10+ min de atraso (5+ se a TomTom marca como forte), fechamento novo de 500 m+ numa
    // rodovia (fechada há mais de 3 dias = obra permanente, não é notícia) ou rua alagada
    if (!TIPO_INC[i.tipo] || (i.tipo !== 'alagamento' && !i.vias?.length)) continue;
    if (i.tipo === 'acidente' && !(i.atraso_min >= 10 || (i.atraso_min >= 5 && i.mag >= 3))) continue;
    if (i.tipo === 'fechada' && (i.km < 0.5 || (i.inicio && agora - new Date(i.inicio) > 3 * 864e5))) continue;
    const v = i.vias?.length ? i.vias.join('/') : (i.de || '').split(' / ')[0];
    if (!v) continue;
    const cid = cidadeDoPonto(i.ponto, e), nome = nomeDeCidade(cid), chave = `inc:${data}:${i.tipo}:${v}:${cid || '-'}:${Math.floor(h / 6)}`;
    if (out.some((x) => x.chave === chave)) continue;
    const desvio = desvioDaPlaca(e, v, cid, agora);
    const fim = i.fim && new Date(i.fim) > agora && new Date(i.fim) - agora < 2 * 864e5 ? i.fim : null;
    out.push({
      chave, tipo: 'transito', prio: 85, urgente: true, grave: false, cidade: cid, url: rotaTransito(cid), tag: `inc-${v}`, ts, expira: fim, emoji: '🚗',
      titulo: (l) => f(T.inc[l], { t: TIPO_INC[i.tipo][l], v, c: nome ? ` · ${nome}` : '' }),
      texto: (l) => f(desvio ? T.incFila[l] : T.incTxt[l], {
        s: desvio?.[l],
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
      chave: `mar:${data}`, tipo: 'mar', prio: 35, grave: false, url: ROTA.horas, tag: 'mar', ts, expira: `${data}T19:00:00-03:00`, emoji: '🌊',
      titulo: (l) => f(T.mar[l], { o: String(om).replace('.', l === 'en' ? '.' : ',') }),
      texto: (l) => f(T.marTxt[l], { r: regs.map((k) => REGIAO_MAR[k][l]).join(E_Y[l]) }),
      acoes: [acao('mar', ROTA.horas)],
    });
  }
  // Água-viva: 2+ pessoas na mesma praia nas últimas 3 h
  for (const [id, r] of Object.entries(e.relatos?.praias || {})) {
    const n = typeof r?.aguaviva === 'number' ? r.aguaviva : 0, p = n >= 2 && PRAIAS.find((x) => x.id === id);
    if (p) out.push({ chave: `medusa:${data}:${id}`, tipo: 'mar', prio: 55, praia: p, grave: false, url: `/playa/${id}`, tag: `medusa-${id}`, ts, expira: null, emoji: '🪼', titulo: (l) => f(T.medusa[l], { p: p.nome }), texto: (l) => f(T.medusaTxt[l], { n }), acoes: [acao('praias', ROTA.praias)] });
  }
  return out.filter((a) => !a.expira || new Date(a.expira) > agora);
}

const juntar = (l, e) => (l.length > 1 ? `${l.slice(0, -1).join(', ')}${e}${l.at(-1)}` : l[0] || '');
const listaFilas = (fs, l) => fs.map((x) => `${nomeEm(x.via, l)} +${x.extra} min`).join(', ');
const caminho = (x, l) => (x.de && x.para ? `${nomeEm(x.de, l)} → ${nomeEm(x.para, l)}: ` : '');
const textoFila = (x, l, s) => `${x.min == null ? f(T.trechoInc[l], { t: caminho(x, l) }) : f(T.trecho[l], { t: caminho(x, l), m: x.min, u: x.normal, x: x.tende === 'sobe' ? T.sobe[l] : '' })} ${s[l]}`;
const chavesFila = (fs, data, h) => fs.map((x) => `fila:${data}:${x.id}:${h < 13 ? 'm' : h < 18 ? 't' : 'n'}`);
const naJanela = (h, [de, ate]) => h >= de && h < ate;

// Avisos que dependem da pessoa: p = { base, cidades, favs, carro }. `chaves` = tudo o que fica marcado como entregue
// (a volta da praia que já citou a fila da SC-401 não deixa essa fila virar outra notificação).
export function avisosPessoais(e, agora = new Date(), p = {}, perfil = null) {
  const out = [], { data, h } = local(agora);
  if (h < 7 || h >= 22) return out;
  const ts = Date.parse(e.atualizado) || +agora;
  const fs = filasDe(e, p, agora).filter((x) => x.tende !== 'desce' || x.forte);
  const top = fs.slice(0, 3), chaves = chavesFila(top, data, h);
  const z = e.zonas?.[p.base] || e.zonas?.centro || e.clima || {}, dias = e.clima?.dias || [];
  if (top.length) {
    const [x, ...resto] = top, s = saida(e, x, p, agora, perfil);
    out.push({
      chave: chaves[0], chaves, tipo: 'transito', prio: 50 + Math.min(30, x.extra), grave: false, url: rotaTransito(x.cidade), tag: 'fila', ts, emoji: '🚗',
      titulo: (l) => f(T.fila[l], { v: nomeEm(x.via, l), n: x.extra }),
      texto: (l) => `${textoFila(x, l, s)}${resto.length ? ` ${f(T.tambem[l], { l: listaFilas(resto, l) })}` : ''}`,
      acoes: [acao('mapa', rotaTransito(x.cidade)), acao('agora', ROTA.agora)],
    });
  }
  const chuvaHoje = (z.chuva_prob_6h ?? z.chuva_prob_3h ?? 0) >= 65 || (dias[0]?.data === data && dias[0].prob >= 80 && dias[0].mm >= 8);
  // praia enchendo: famosas da região dela e favoritas, com a troca pronta
  // sem leitura de clima não se fala de praia; sem trânsito fresco (metade das vias na última hora) não se diz "sem fila"
  const temClima = !!e.clima, vs = e.corredores?.vias || [];
  const transitoFresco = vs.length > 0 && vs.filter((v) => v.lido_em && agora - Date.parse(v.lido_em) <= 60 * 6e4).length >= vs.length / 2;
  if (temClima && h >= 9 && h < 14 && !chuvaHoje) {
    const ch = praiasCheias(e, p, agora, 1).slice(0, 2), b = ch.length ? praiasBoas(e, p, agora, { excluir: ch.map((x) => x.praia.id) }) : [];
    if (b.length) out.push({
      chave: `praia:${data}`, tipo: 'praia', prio: 45, grave: false, url: ROTA.agora, tag: 'praia', ts, emoji: '🏖️',
      titulo: (l) => f((ch.length > 1 ? T.cheias : T.cheia)[l], { p: juntar(ch.map((x) => x.praia.nome), E_Y[l]) }),
      texto: (l) => f(T.cheiaTxt[l], { b: juntar(b.map((x) => x.praia.nome), E_Y[l]) }),
      acoes: [acao('agora', ROTA.agora), acao('praias', ROTA.praias)],
    });
  }
  const maisCheia = () => {
    const l = PRAIAS.filter((x) => (x.pop ?? 0) >= 0.9 && noEntorno(x, p.base) && (!p.base || x.regiao === p.base || !PRAIAS.some((y) => y.regiao === p.base && (y.pop ?? 0) >= 0.9)));
    return l.map((x) => ({ p: x, h: curvaDoDia(null, x).find((c) => c.v >= 75)?.h })).filter((x) => x.h).sort((a, b) => a.h - b.h || b.p.pop - a.p.pop)[0] || null;
  };
  // ── os 3 fixos
  if (temClima && naJanela(h, ROTINA.plano)) {
    const b = chuvaHoje ? [] : praiasBoas(e, p, agora, { h: Math.max(10, h) }), c = chuvaHoje ? null : maisCheia();
    const v = { m: z.max ?? dias[0]?.max ?? z.temp ?? '–', q: z.chuva_prob_6h ?? z.chuva_prob_3h ?? dias[0]?.prob ?? 0 };
    out.push({
      chave: `plano:${data}`, chaves: [`plano:${data}`, ...chaves], tipo: 'plano', rotina: true, prio: 80, grave: false, url: chuvaHoje ? ROTA.planoChuva : ROTA.agora, tag: 'plano', ts, emoji: chuvaHoje ? '🌧️' : '☀️',
      titulo: (l) => (chuvaHoje ? T.planoChuva[l] : b[0] ? f(T.plano[l], { p: b[0].praia.nome }) : f(T.planoSem[l], v)),
      texto: (l) => `${chuvaHoje || b[0] ? f(T.planoTxt[l], v) : ''}${chuvaHoje ? ` ${T.planoTeto[l]}` : ''}${b[1] ? f(T.planoOutra[l], { p: b[1].praia.nome }) : ''}${c && c.h > h ? f(T.planoEnche[l], { p: c.p.nome, h: horaTxt(c.h, l) }) : ''}${top.length ? f(T.filasAgora[l], { l: listaFilas(top.slice(0, 2), l) }) : ''}`.trim(),
      acoes: chuvaHoje ? [acao('plano', ROTA.planoChuva), acao('horas', ROTA.horas)] : [acao('agora', ROTA.agora), acao('mapa', ROTA.transito)],
    });
  }
  if (naJanela(h, ROTINA.volta) && (top.length || transitoFresco)) {
    const x = top[0], s = x && saida(e, x, p, agora, perfil), resto = top.slice(1);
    out.push({
      chave: `volta:${data}`, chaves: [`volta:${data}`, ...(x ? chaves : [])], tipo: 'plano', rotina: true, prio: 82, grave: false, url: x ? rotaTransito(x.cidade) : ROTA.transito, tag: 'volta', ts, emoji: '🚗',
      titulo: (l) => (x ? f(T.volta[l], { v: nomeEm(x.via, l), n: x.extra }) : T.voltaOk[l]),
      texto: (l) => (x ? `${textoFila(x, l, s)}${resto.length ? ` ${f(T.tambem[l], { l: listaFilas(resto, l) })}` : ''}` : T.voltaOkTxt[l]),
      acoes: [acao('mapa', x ? rotaTransito(x.cidade) : ROTA.transito)],
    });
  }
  const am = local(+agora + 864e5).data, d1 = dias.find((x) => x.data === am);
  if (naJanela(h, ROTINA.vespera) && d1) {
    const chove = d1.prob >= 65 && d1.mm >= 5, c = chove || d1.prob >= 50 ? null : maisCheia();
    out.push({
      chave: `vespera:${data}`, chaves: [`vespera:${data}`, ...chaves], tipo: 'plano', rotina: true, prio: 80, grave: false, url: chove ? ROTA.planoChuva : ROTA.horas, tag: 'vespera', ts, emoji: chove ? '🌧️' : '🌙',
      titulo: (l) => f(T.vespera[l], { m: d1.max, q: d1.prob }),
      texto: (l) => `${chove ? T.vesperaChuva[l] : c ? f(T.vesperaSol[l], { p: c.p.nome, h: horaTxt(c.h, l) }) : T.vesperaLeve[l]}${!chove && d1.uv >= 8 ? f(T.uvAlto[l], { n: d1.uv }) : ''}${top.length ? f(T.filasAgora[l], { l: listaFilas(top.slice(0, 2), l) }) : ''}`,
      acoes: [chove ? acao('plano', ROTA.planoChuva) : acao('clima', ROTA.horas), acao('praias', ROTA.praias)],
    });
  }
  return out;
}

// O que vai no push (o service worker lê: public/sw.js). O 1º da lista é o principal; os outros viram linhas no corpo.
export function corpoNotificacao(lista, l = 'es') {
  const [a, ...resto] = lista;
  const acoes = (a.acoes || []).map((x) => ({ action: x.acao, title: lg(x.titulo, l), url: x.url }));
  return {
    titulo: `${a.emoji ? `${a.emoji} ` : ''}${a.titulo(l)}`, texto: [a.texto(l), ...resto.map((x) => `· ${x.titulo(l)}`)].join('\n'),
    url: a.url, tag: a.tag, ts: a.ts, idioma: l, acoes: resto.length ? [...acoes.slice(0, 1), { action: 'avisos', title: ACAO.avisos[l], url: ROTA.avisos }] : acoes,
  };
}
// Notificação de teste (api/avisos-teste.mjs)
export const corpoTeste = (l = 'es') => ({ titulo: T.teste[l] || T.teste.es, texto: T.testeTxt[l] || T.testeTxt.es, url: ROTA.avisos, tag: 'teste', ts: Date.now(), idioma: l, acoes: [] });

export const TIMEOUT_PUSH_MS = 5000;
export const assinarVapid = (E) => webpush.setVapidDetails((E.VAPID_SUBJECT || '').trim() || 'https://app.scexplorer.online', E.VAPID_PUBLIC_KEY, E.VAPID_PRIVATE_KEY);
const CAMPOS = 'id,endpoint,p256dh,auth,idioma,avisos,falhas,envios_dia,envios_data,enviados';

// O aviso serve para esta pessoa? (interruptores, cidades, região onde se hospeda, praias favoritas)
function serve(a, p) {
  if (a.grave) return true; // grave do INMET passa mesmo com o tipo desligado
  if (p[a.tipo] === false) return false;
  // hospedado no litoral norte: chuva, tormenta e mar da Ilha não interessam
  if (LITORAL_NORTE.includes(p.base) && !a.cidade && (a.zonas !== undefined || a.tag === 'mar')) return false;
  if (a.tipo === 'transito' || (a.tipo === 'chuva' && a.cidade)) return !!a.chaves || cidadeInteressa(cidadesDe(p), a.cidade);
  if (a.praia) return (p.favs || []).includes(a.praia.id) || (noEntorno(a.praia, p.base) && (!p.base || a.praia.regiao === p.base));
  // chuva ou tormenta em 1 ou 2 zonas longe de onde a pessoa se hospeda não é notícia para ela
  if (a.zonas && p.base && a.zonas.length < 3) return a.zonas.includes(p.base) || (p.base === 'centro' && !a.torm);
  return true;
}

// Escolhe o que esta pessoa recebe nesta rodada: [] ou a lista (o 1º é o principal). Exportada para os testes.
export function escolher(lista, s, agora = new Date()) {
  const p = s.avisos || {}, { data: hoje, h } = local(agora), ja = s.enviados || {};
  const novo = (a) => (a.chaves ? !(a.rotina ? ja[a.chave] : a.chaves.slice(0, 1).every((k) => ja[k])) : !ja[a.chave]);
  const l = lista.filter((a) => serve(a, p) && novo(a)).sort((a, b) => b.grave - a.grave || (b.prio || 0) - (a.prio || 0));
  const graves = l.filter((a) => a.grave);
  if (emSilencio(h) && p.silencio !== false) return graves.slice(0, 3);
  const n = s.envios_data === hoje ? s.envios_dia || 0 : 0, passou = ja._u ? (agora - new Date(ja._u)) / 6e4 : Infinity;
  const pode = (a) => n < (a.rotina ? TETO_DIA : a.urgente ? Math.min(TETO_DIA, tetoDaHora(h) + 1) : tetoDaHora(h))
    && passou >= (a.urgente ? ESPERA_MIN.urgente : a.rotina ? ESPERA_MIN.rotina : ESPERA_MIN.normal);
  const nomeadas = l.filter((a) => !a.grave && pode(a));
  if (!graves.length && !nomeadas.length) return [];
  // fila e plano/volta contam a mesma fila: com um deles saindo, o aviso de fila não vai junto
  const fixo = nomeadas.find((a) => a.rotina);
  const resto = nomeadas.filter((a) => !(fixo && a !== fixo && a.tag === 'fila'));
  return [...graves, ...resto].slice(0, 3);
}

// Envia para cada inscrição o que vale para ela agora e guarda nela o que foi entregue.
// `enviar` existe para o teste (padrão: web-push).
export async function enviarAvisos(E, db, estado, agora = new Date(), { enviar = (s, corpo, op) => webpush.sendNotification(s, corpo, op) } = {}) {
  const res = { avisos: 0, entregas: 0, removidas: 0, falhas: 0, agrupadas: 0 };
  if (!E.VAPID_PUBLIC_KEY || !E.VAPID_PRIVATE_KEY || !db) return { ...res, pulado: 'sem VAPID ou banco' };
  const gerais = avisosDaRodada(estado, agora);
  res.avisos = gerais.length;
  const { data: hoje, h } = local(agora);
  const subs = (await db(`push_inscricoes?select=${CAMPOS}&falhas=lt.5&limit=5000`)) || [];
  // os avisos pessoais dependem só de base, cidades, favoritas e carro: calcula uma vez por combinação
  const memo = new Map();
  const pessoais = (p) => {
    const k = JSON.stringify([p.base || null, p.cidades || null, p.favs || null, p.carro !== false]);
    if (!memo.has(k)) memo.set(k, avisosPessoais(estado, agora, p, estado.push_perfil));
    return memo.get(k);
  };
  const plano = [];
  for (const s of subs) {
    const l = escolher([...gerais, ...(emSilencio(h) ? [] : pessoais(s.avisos || {}))], s, agora);
    if (l.length) plano.push([s, l]);
  }
  if (!plano.length) return res;
  assinarVapid(E);
  const remover = new Set(), entregues = [], erros = new Map(); // id → falhas atuais
  for (let i = 0; i < plano.length; i += 50) {
    await Promise.allSettled(plano.slice(i, i + 50).map(async ([s, l]) => {
      const idioma = ['es', 'pt', 'en'].includes(s.idioma) ? s.idioma : 'es';
      try {
        await enviar({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(corpoNotificacao(l, idioma)),
          { TTL: l[0].rotina ? 2 * 3600 : 3600, timeout: TIMEOUT_PUSH_MS, urgency: l.some((a) => a.grave || ['transito', 'chuva', 'plano'].includes(a.tipo)) ? 'high' : 'normal' });
        res.entregas++; if (l.length > 1) res.agrupadas++;
        entregues.push([s, l]);
      } catch (err) {
        if ([404, 410].includes(err?.statusCode)) remover.add(s.id);
        else erros.set(s.id, s.falhas || 0);
      }
    }));
  }
  if (remover.size) { await db(`push_inscricoes?id=in.(${[...remover].join(',')})`, { method: 'DELETE', prefer: 'return=minimal' }).catch(() => {}); res.removidas = remover.size; }
  // entregue → zera as falhas, guarda as chaves e soma no contador do dia; inscrições com o mesmo resultado vão juntas
  const grupos = new Map(), em = agora.toISOString();
  for (const [s, l] of entregues) {
    const conta = l.some((a) => !a.grave);
    const enviados = Object.fromEntries(Object.entries(s.enviados || {}).filter(([, t]) => agora - new Date(t) < 48 * 36e5));
    for (const a of l) for (const k of a.chaves || [a.chave]) enviados[k] = em;
    if (conta) enviados._u = em;
    const body = JSON.stringify({ falhas: 0, ultimo_envio: em, enviados, envios_dia: (s.envios_data === hoje ? s.envios_dia || 0 : 0) + (conta ? 1 : 0), envios_data: hoje });
    grupos.set(body, [...(grupos.get(body) || []), s.id]);
  }
  const partes = [...grupos].flatMap(([b, ids]) => Array.from({ length: Math.ceil(ids.length / 200) }, (_, i) => [b, ids.slice(i * 200, i * 200 + 200)]));
  for (let i = 0; i < partes.length; i += 25) {
    const r = await Promise.allSettled(partes.slice(i, i + 25).map(([b, ids]) => db(`push_inscricoes?id=in.(${ids.join(',')})`, { method: 'PATCH', body: JSON.parse(b), prefer: 'return=minimal' })));
    const erro = r.find((x) => x.status === 'rejected');
    if (erro) res.erro_gravar = String(erro.reason?.message || erro.reason).slice(0, 120);
  }
  // erro de rede/timeout/5xx → falhas + 1 (uma vez por rodada); com 5 a inscrição sai do filtro falhas=lt.5
  const lista2 = [...erros].filter(([id]) => !remover.has(id)).slice(0, 200);
  res.falhas = lista2.length;
  await Promise.allSettled(lista2.map(([id, n]) => db(`push_inscricoes?id=eq.${id}`, { method: 'PATCH', body: { falhas: Math.min(32767, n + 1) }, prefer: 'return=minimal' })));
  return res;
}
