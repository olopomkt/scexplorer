// Coletor do SC Explorer: lê as fontes, monta o "estado" (um retrato do momento) e grava no Supabase.
// Roda na Vercel Function api/coletar.mjs (chamada a cada 12 min pelo pg_cron do Supabase) e no script local (npm run coletar).
// Fontes: WeatherAPI (clima, zonas, ar), Open-Meteo Marine (ondas, água, maré), TomTom (trânsito, incidentes, rotas),
// INMET (avisos), AwesomeAPI com ExchangeRate-API de reserva (câmbio). Também resume os relatos das praias e dispara os avisos no celular.
import { resumirRelatos } from './base.mjs';
import { enviarAvisos } from './push.mjs';
import { CORREDORES } from './corredores.mjs';
import { lerMedicoes, lerOpenWeather, decidirTempo, iconeDe, misturarProb } from './tempo.mjs';
// Nenhuma IA. Se uma fonte falhar, a seção dela fica com o último valor bom (marcada em `falhas`).

export const TRECHOS = [
  // ponto = onde a TomTom encaixa o segmento (testado em 23/11/2026). de → para = sentido do fluxo.
  { id: 'sc401', via: 'SC-401', de: 'Centro', para: 'Norte de la Isla', regiao: 'norte', ponto: [-27.50499, -48.51397] },
  { id: 'sc403', via: 'SC-403', de: 'SC-401', para: 'Ingleses', regiao: 'norte', ponto: [-27.44806, -48.42997] },
  { id: 'lagoa', via: 'SC-404', de: 'Lagoa', para: 'Itacorubi', regiao: 'leste', ponto: [-27.59975, -48.48406] },
  { id: 'riotavares', via: 'SC-406', de: 'Lagoa', para: 'Rio Tavares', regiao: 'sul', ponto: [-27.64485, -48.47696] },
  { id: 'viaexpsul', via: 'Via Expressa Sul', de: 'Aeropuerto', para: 'Centro', regiao: 'sul', ponto: [-27.62251, -48.52769] },
  { id: 'ponte', via: 'Puentes', de: 'Isla', para: 'Continente', regiao: 'centro', ponto: [-27.5965, -48.5635] },
  // 16/12/2026: pontos de sc401, sc403, lagoa, riotavares, viaexpsul, sc406sul e sc410gcr movidos para cima da via (os
  // antigos ficavam a 0,6–1,9 km da rodovia, em mata ou na água); conferidos na flowSegmentData (segmento certo devolvido).
  { id: 'beiramar', via: 'Beira-Mar Norte', de: 'Agronômica', para: 'Centro', regiao: 'centro', ponto: [-27.5830, -48.5470] },
  // 05/12/2026: pontos novos conferidos na TomTom (nome da via nas duas pontas do segmento).
  { id: 'tunel', via: 'Túnel Antonieta de Barros', de: 'Centro', para: 'Aeropuerto', regiao: 'sul', ponto: [-27.6078, -48.5461] },
  { id: 'sc406barra', via: 'SC-406', de: 'Lagoa', para: 'Rio Vermelho', regiao: 'leste', ponto: [-27.5830, -48.4420] },
  { id: 'sc406sul', via: 'SC-405', de: 'Rio Tavares', para: 'Morro das Pedras', regiao: 'sul', ponto: [-27.67859, -48.50903] }, // id antigo mantido (histórico); no OSM é a SC-405
  { id: 'br101pal', via: 'BR-101', de: 'São José', para: 'Palhoça', regiao: 'palhoca', ponto: [-27.6233, -48.6524] },
  { id: 'br101pinheira', via: 'BR-101', de: 'Palhoça', para: 'Pinheira', regiao: 'palhoca', ponto: [-27.8500, -48.6400] },
  { id: 'contorno', via: 'Contorno Viário', de: 'Palhoça', para: 'Biguaçu', regiao: 'continente', ponto: [-27.6000, -48.6900] },
  // 09/12/2026: "SC-410" saiu do rótulo (o id fica): no OSM a SC-410 é Tijucas–Nova Trento e a via de GCR é a
  // Rod. Francisco Wollinger, sem número estadual; o guia e a ALESC (2009) dizem SC-410, sem fonte oficial atual.
  { id: 'sc410gcr', via: 'Rod. Francisco Wollinger', de: 'BR-101', para: 'Gob. Celso Ramos', regiao: 'gcr', ponto: [-27.37245, -48.61079] },
];

// Vias lidas pela TomTom Routing: lista em corredores.mjs (134 vias desde 24/12/2026, com a distância de referência).
export { CORREDORES };

// Tempo de viagem a partir do Centro (ida de manhã, volta à tarde). TomTom Routing com trânsito.
export const ROTAS = [
  { id: 'jurere', nome: 'Jurerê', ponto: [-27.4400, -48.4960] },
  { id: 'ingleses', nome: 'Ingleses', ponto: [-27.4370, -48.3960] },
  { id: 'lagoa', nome: 'Lagoa da Conceição', ponto: [-27.6030, -48.4680] },
  { id: 'campeche', nome: 'Campeche', ponto: [-27.6800, -48.4850] },
  { id: 'aeroporto', nome: 'Aeropuerto', ponto: [-27.6700, -48.5470] },
  { id: 'guarda', nome: 'Guarda do Embaú', ponto: [-27.9000, -48.5900] },
  { id: 'gcr', nome: 'Gob. Celso Ramos', ponto: [-27.3260, -48.5400] },
  { id: 'portobelo', nome: 'Porto Belo', ponto: [-27.15782, -48.55445] },
  { id: 'bombinhas', nome: 'Bombinhas', ponto: [-27.14744, -48.49916] },
];
// Destinos no mesmo caminho saem numa chamada só: Centro → Porto Belo → Bombinhas (a 1ª perna é Porto Belo; as duas, Bombinhas).
export const GRUPOS_ROTAS = [...ROTAS.filter((r) => !['portobelo', 'bombinhas'].includes(r.id)).map((r) => [r]), ROTAS.filter((r) => ['portobelo', 'bombinhas'].includes(r.id))];
const ORIGEM_ROTAS = [-27.5970, -48.5530]; // Centro (Praça XV)

const PONTOS_MAR = { norte: '-27.43,-48.39', leste: '-27.62,-48.42', sul: '-27.70,-48.48', palhoca: '-27.90,-48.57', gcr: '-27.33,-48.52', bombinhas: '-27.15,-48.46' };
// Clima por zona (vento e chuva mudam muito entre o norte, o sul e o continente).
const PONTOS_CLIMA = { norte: '-27.45,-48.45', centro: '-27.59,-48.55', continente: '-27.59,-48.62', leste: '-27.60,-48.45', sul: '-27.73,-48.50', palhoca: '-27.85,-48.61', gcr: '-27.32,-48.56', tijucas: '-27.24,-48.63', portobelo: '-27.16,-48.57', bombinhas: '-27.16,-48.49' };
const CIDADE = '-27.59,-48.55';
const GEOCODE_FLORIPA = '4205407';
const TZ = '-03:00'; // Brasil sem horário de verão desde 2019

const espera = (ms) => AbortSignal.timeout(ms);
async function json(url, ms = 9000) {
  const r = await fetch(url, { signal: espera(ms), headers: { 'user-agent': 'sc-explorer-coletor/1.0' } });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.json();
}
const iso = (local) => local.replace(' ', 'T') + ':00' + TZ; // "2026-11-23 13:33" → ISO com fuso
const hm12 = (s) => { // "06:49 PM" → "18:49"
  const m = /(\d+):(\d+)\s*(AM|PM)/i.exec(s || ''); if (!m) return null;
  let h = +m[1] % 12; if (m[3].toUpperCase() === 'PM') h += 12;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
};
const r1 = (n) => Math.round(n * 10) / 10;

// Código da WeatherAPI → condição própria (traduzida no app) e ícone.
export function condicao(code, dia = 1) {
  const c = +code;
  if (c === 1000) return { cond: 'despejado', icone: dia ? 'sol' : 'lua' };
  if (c === 1003) return { cond: 'parcial', icone: dia ? 'sol-nuvem' : 'lua-nuvem' };
  if ([1006, 1009].includes(c)) return { cond: 'nublado', icone: 'nuvem' };
  if ([1030, 1135, 1147].includes(c)) return { cond: 'neblina', icone: 'nuvem' };
  if ([1087, 1273, 1276, 1279, 1282].includes(c)) return { cond: 'tormenta', icone: 'tormenta' };
  if ([1186, 1189, 1192, 1195, 1243, 1246].includes(c)) return { cond: 'chuva', icone: 'chuva' };
  if ([1063, 1150, 1153, 1180, 1183, 1240, 1072, 1168, 1171, 1198, 1201].includes(c)) return { cond: 'chuvisco', icone: 'chuva' };
  return { cond: 'nublado', icone: 'nuvem' };
}
// Código WMO do Open-Meteo → mesma condição própria. Tabela "WMO Weather interpretation codes" em https://open-meteo.com/en/docs
export function condicaoWMO(code, dia = 1) {
  const c = +code;
  if (c === 0) return { cond: 'despejado', icone: dia ? 'sol' : 'lua' };
  if (c === 1 || c === 2) return { cond: 'parcial', icone: dia ? 'sol-nuvem' : 'lua-nuvem' };
  if (c === 45 || c === 48) return { cond: 'neblina', icone: 'nuvem' };
  if (c >= 95) return { cond: 'tormenta', icone: 'tormenta' };
  if ([63, 65, 66, 67, 81, 82].includes(c)) return { cond: 'chuva', icone: 'chuva' };
  if ([51, 53, 55, 56, 57, 61, 80].includes(c)) return { cond: 'chuvisco', icone: 'chuva' };
  return { cond: 'nublado', icone: 'nuvem' }; // 3 e o resto (neve não acontece aqui)
}
const DIAS_PREVISAO = 5; // hoje, amanhã e mais 3
// Pontos de 3 em 3 horas de um dia (para os dias sem "hora por hora").
const H3 = [0, 3, 6, 9, 12, 15, 18, 21];

// A WeatherAPI do plano grátis para em 3 dias (testado em 08/12/2026: days=5 devolve 3). Os dias que faltam vêm do
// Open-Meteo Forecast (grátis, sem chave), no MESMO ponto do clima. Falhou: ficam só os dias da WeatherAPI.
async function lerDiasOpenMeteo(ja) {
  const [la, lo] = CIDADE.split(',');
  const j = await json(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,uv_index_max,wind_speed_10m_max,wind_gusts_10m_max,sunrise,sunset&hourly=temperature_2m,precipitation_probability,weather_code,is_day&timezone=America%2FSao_Paulo&forecast_days=${DIAS_PREVISAO}`, 8000);
  const d = j.daily, h = j.hourly;
  if (!d?.time?.length) return [];
  return d.time.map((data, i) => {
    if (ja.has(data) || d.temperature_2m_max[i] == null) return null;
    const h3 = H3.map((hr) => {
      const x = h.time.indexOf(`${data}T${String(hr).padStart(2, '0')}:00`);
      return x < 0 || h.temperature_2m[x] == null ? null : { h: hr, temp: Math.round(h.temperature_2m[x]), prob: h.precipitation_probability[x] ?? null, ...condicaoWMO(h.weather_code[x], h.is_day[x]) };
    }).filter(Boolean);
    return {
      data, max: Math.round(d.temperature_2m_max[i]), min: Math.round(d.temperature_2m_min[i]), prob: d.precipitation_probability_max[i] ?? null,
      mm: r1(d.precipitation_sum[i] ?? 0), uv: d.uv_index_max[i] == null ? null : Math.round(d.uv_index_max[i]),
      vento_max: d.wind_speed_10m_max[i] == null ? null : Math.round(d.wind_speed_10m_max[i]), rajada_max: d.wind_gusts_10m_max[i] == null ? null : Math.round(d.wind_gusts_10m_max[i]),
      nascer: d.sunrise[i]?.slice(11, 16) || null, por: d.sunset[i]?.slice(11, 16) || null,
      ...condicaoWMO(d.weather_code[i], 1), h3, fonte: 'Open-Meteo',
    };
  }).filter(Boolean);
}

const LUA = {
  'new moon': 'nova', 'waxing crescent': 'crescente', 'first quarter': 'quarto_crescente', 'waxing gibbous': 'gibosa_crescente',
  'full moon': 'cheia', 'waning gibbous': 'gibosa_minguante', 'last quarter': 'quarto_minguante', 'third quarter': 'quarto_minguante', 'waning crescent': 'minguante',
};

async function lerClima(E, agora) {
  const base = `https://api.weatherapi.com/v1`;
  const ontem = new Date(agora.getTime() - 864e5 - 3 * 36e5).toISOString().slice(0, 10);
  const [f, h] = await Promise.all([
    json(`${base}/forecast.json?key=${E.WEATHERAPI_KEY}&q=${CIDADE}&days=3&alerts=no&aqi=yes`),
    json(`${base}/history.json?key=${E.WEATHERAPI_KEY}&q=${CIDADE}&dt=${ontem}`).catch(() => null),
  ]);
  const c = f.current, dias = f.forecast.forecastday;
  const extras = dias.length < DIAS_PREVISAO ? await lerDiasOpenMeteo(new Set(dias.map((d) => d.date))).catch(() => []) : [];
  const agoraEpoch = Math.floor(agora.getTime() / 1000);
  const todasHoras = dias.flatMap((d) => d.hour);
  const prox = todasHoras.filter((x) => x.time_epoch >= agoraEpoch - 3600).slice(0, 25);
  const prox6 = prox.slice(0, 6);
  const passadas = [...(h?.forecast?.forecastday?.[0]?.hour || []), ...dias[0].hour]
    .filter((x) => x.time_epoch <= agoraEpoch && x.time_epoch > agoraEpoch - 24 * 3600);
  const hoje = dias[0].hour;
  const uvMax = Math.max(...hoje.map((x) => x.uv), dias[0].day.uv || 0);
  const forte = hoje.filter((x) => x.uv >= Math.min(8, uvMax * 0.8) && x.is_day);
  const tMax = Math.max(...hoje.map((x) => x.temp_c));
  const quente = hoje.filter((x) => x.temp_c >= tMax - 1.5);
  const hora = (x) => +x.time.slice(11, 13);
  const cc = condicao(c.condition.code, c.is_day);
  return {
    temp: Math.round(c.temp_c), sensacao: Math.round(c.feelslike_c), ...cc, dia: !!c.is_day,
    uv: r1(c.uv), vento_kmh: Math.round(c.wind_kph), vento_dir: c.wind_dir, vento_grau: c.wind_degree, rajada_kmh: Math.round(c.gust_kph || 0),
    umidade: c.humidity, nuvens: c.cloud, visib_km: c.vis_km, pressao: Math.round(c.pressure_mb || 0),
    // Qualidade do ar: índice US EPA 1 (bom) a 6 (perigoso) e PM2.5 em µg/m³.
    ar: c.air_quality ? { indice: c.air_quality['us-epa-index'] || null, pm25: r1(c.air_quality.pm2_5 || 0) } : null,
    vento_max_hoje: Math.round(Math.max(...hoje.map((x) => x.wind_kph))), rajada_max_hoje: Math.round(Math.max(...hoje.map((x) => x.gust_kph || 0))),
    max: Math.round(dias[0].day.maxtemp_c), min: Math.round(dias[0].day.mintemp_c),
    uv_max_hoje: Math.round(uvMax),
    pico_uv: forte.length ? [hora(forte[0]), hora(forte[forte.length - 1]) + 1] : null,
    pico_calor: quente.length ? [hora(quente[0]), hora(quente[quente.length - 1]) + 1] : null,
    chuva_prob_6h: Math.max(0, ...prox6.map((x) => x.chance_of_rain)),
    chuva_prox_6h_mm: r1(prox6.reduce((s, x) => s + x.precip_mm, 0)),
    chuva_24h_passadas_mm: r1(passadas.reduce((s, x) => s + x.precip_mm, 0)),
    horas: prox.map((x) => ({ t: iso(x.time), temp: Math.round(x.temp_c), prob: x.chance_of_rain, mm: r1(x.precip_mm), uv: r1(x.uv), vento: Math.round(x.wind_kph), rajada: Math.round(x.gust_kph || 0), grau: x.wind_degree, dir: x.wind_dir, ...condicao(x.condition.code, x.is_day) })),
    dias: [...dias.map((d) => ({
      data: d.date, max: Math.round(d.day.maxtemp_c), min: Math.round(d.day.mintemp_c), prob: d.day.daily_chance_of_rain, mm: r1(d.day.totalprecip_mm), uv: Math.round(d.day.uv),
      vento_max: Math.round(d.day.maxwind_kph), rajada_max: Math.round(Math.max(0, ...d.hour.map((x) => x.gust_kph || 0))),
      nascer: hm12(d.astro?.sunrise), por: hm12(d.astro?.sunset), lua: LUA[(d.astro?.moon_phase || '').toLowerCase()] || null, lua_ilum: +d.astro?.moon_illumination || 0,
      h3: H3.map((hr) => d.hour[hr]).filter(Boolean).map((x) => ({ h: +x.time.slice(11, 13), temp: Math.round(x.temp_c), prob: x.chance_of_rain, ...condicao(x.condition.code, x.is_day) })),
      ...condicao(d.day.condition.code, 1), fonte: 'WeatherAPI',
    })), ...extras],
    astro: {
      nascer: hm12(dias[0].astro.sunrise), por: hm12(dias[0].astro.sunset),
      lua: LUA[(dias[0].astro.moon_phase || '').toLowerCase()] || null, lua_ilum: +dias[0].astro.moon_illumination || 0,
      amanha: { nascer: hm12(dias[1]?.astro?.sunrise), por: hm12(dias[1]?.astro?.sunset) },
    },
  };
}

// Cada zona tem o SEU tempo (26/12/2026): agora = medição + dois modelos (api/_lib/tempo.mjs), e as próximas horas do
// ponto dela (chance de chuva = média WeatherAPI e OpenWeather). `falhas`: Cemaden, METAR e OpenWeather podem cair sem derrubar a zona.
async function lerZonas(E, agora, falhas = {}, antes = []) {
  const agoraEpoch = Math.floor(agora.getTime() / 1000);
  const med = lerMedicoes(json, agora, falhas, antes);
  let semOw = 0;
  const ent = await Promise.all(Object.entries(PONTOS_CLIMA).map(async ([id, q]) => {
    try {
      const ponto = q.split(',').map(Number);
      const [f, ow, m] = await Promise.all([json(`https://api.weatherapi.com/v1/forecast.json?key=${E.WEATHERAPI_KEY}&q=${q}&days=2&alerts=no&aqi=no`), lerOpenWeather(json, E.OPENWEATHER_KEY, ponto), med]);
      if (!ow.agora) semOw++;
      const c = f.current, dias = f.forecast.forecastday, dia = !!c.is_day;
      const d = decidirTempo({ ponto, wa: { code: c.condition.code, mm: c.precip_mm, nuvens: c.cloud }, ow: ow.agora, ...m });
      const icone = iconeDe(d.cond, dia);
      const horas = dias.flatMap((x) => x.hour).filter((x) => x.time_epoch >= agoraEpoch - 3600).slice(0, 18).map((x, i) => {
        const prob = misturarProb(x.chance_of_rain, x.time_epoch * 1000, ow.blocos);
        const h = { t: iso(x.time), temp: Math.round(x.temp_c), prob, mm: r1(x.precip_mm), uv: r1(x.uv), vento: Math.round(x.wind_kph), rajada: Math.round(x.gust_kph || 0), grau: x.wind_degree, dir: x.wind_dir, ...condicao(x.condition.code, x.is_day) };
        // a hora que está correndo mostra o que foi observado, não o que se previa para ela
        if (i === 0) Object.assign(h, { cond: d.cond, icone, prob: d.chovendo ? 100 : Math.min(prob, 50), mm: d.chovendo ? Math.max(h.mm, d.mm_h) : 0 });
        // previsão de chuva em que só uma fonte acredita (chance média baixa) não pinta a hora de chuva
        else if (prob < 40 && ['chuva', 'tormenta'].includes(h.icone)) Object.assign(h, { cond: 'nublado', icone: 'nuvem' });
        return h;
      });
      const h3 = horas.slice(0, 3), h6 = horas.slice(0, 6), soma = (l) => r1(l.reduce((s, x) => s + x.mm, 0));
      return [id, {
        temp: Math.round(c.temp_c), sensacao: Math.round(c.feelslike_c), cond: d.cond, icone, dia, umidade: c.humidity, uv: r1(c.uv), nuvens: d.nuvens ?? c.cloud, visib_km: c.vis_km,
        vento_kmh: Math.round(c.wind_kph), vento_dir: c.wind_dir, vento_grau: c.wind_degree, rajada_kmh: Math.round(c.gust_kph || 0),
        max: Math.round(dias[0].day.maxtemp_c), min: Math.round(dias[0].day.mintemp_c),
        chovendo: d.chovendo, certeza: d.certeza, medidor: d.medidor, trovoada_perto: d.trovoada_perto,
        chuva_prob_3h: Math.max(0, ...h3.map((x) => x.prob)), chuva_mm_3h: soma(h3), chuva_prob_6h: Math.max(0, ...h6.map((x) => x.prob)), chuva_prox_6h_mm: soma(h6),
        horas,
      }];
    } catch { return [id, null]; }
  }));
  if (semOw) falhas.openweather = E.OPENWEATHER_KEY ? `sem resposta em ${semOw} zonas` : 'sem OPENWEATHER_KEY';
  const zonas = Object.fromEntries(ent.filter(([, v]) => v));
  if (!Object.keys(zonas).length) throw new Error('WeatherAPI sem resposta em nenhuma zona');
  return { zonas, cemaden: (await med).cemaden };
}
// O clima "geral" (quem não informou onde está, e a cópia antiga do app) é o da zona Centro: o mesmo tempo agora e as mesmas horas.
const CAMPOS_ZONA = ['temp', 'sensacao', 'cond', 'icone', 'dia', 'umidade', 'uv', 'nuvens', 'vento_kmh', 'vento_dir', 'vento_grau', 'rajada_kmh', 'chovendo', 'certeza', 'medidor', 'trovoada_perto', 'chuva_prob_6h', 'chuva_prox_6h_mm'];
export function climaDoCentro(clima, z) {
  if (!clima || !z) return clima;
  const out = { ...clima };
  for (const k of CAMPOS_ZONA) if (z[k] !== undefined) out[k] = z[k];
  const porHora = new Map((z.horas || []).map((h) => [h.t, h]));
  out.horas = (clima.horas || []).map((h) => porHora.get(h.t) || h);
  return out;
}

// Câmbio: reais por 1 unidade de cada moeda, de hora em hora (planoDaRodada; a falha também espera 1 h).
// 1) AwesomeAPI (grátis, sem chave). Na Vercel ela devolve 429 com frequência (IP compartilhado; medido em 07/12/2026).
// 2) Plano B: ExchangeRate-API "open access" (grátis, sem chave, 1 atualização por dia). Os termos pedem atribuição:
//    `fonte` vai no objeto para o app citar ("Rates By Exchange Rate API").
const p5 = (n) => (Number.isFinite(n) && n > 0 ? +n.toPrecision(5) : null);
export async function lerCambioAwesome() {
  const j = await json('https://economia.awesomeapi.com.br/json/last/USD-BRL,ARS-BRL,CLP-BRL,UYU-BRL,EUR-BRL', 8000);
  const m = (k) => (j[k] ? p5(+j[k].bid) : null);
  const v = { usd: m('USDBRL'), ars: m('ARSBRL'), clp: m('CLPBRL'), uyu: m('UYUBRL'), eur: m('EURBRL'), cotado_em: j.USDBRL?.create_date || null, fonte: 'AwesomeAPI' };
  if (!v.usd) throw new Error('economia.awesomeapi.com.br sem USD');
  return v;
}
export async function lerCambioErApi() {
  const j = await json('https://open.er-api.com/v6/latest/BRL', 8000);
  if (j?.result !== 'success' || !j.rates) throw new Error('open.er-api.com sem cotação');
  const m = (k) => (j.rates[k] ? p5(1 / j.rates[k]) : null); // base BRL: rates.X = X por 1 real → reais por 1 X = 1/rates.X
  const v = { usd: m('USD'), ars: m('ARS'), clp: m('CLP'), uyu: m('UYU'), eur: m('EUR'), cotado_em: j.time_last_update_unix ? new Date(j.time_last_update_unix * 1000).toISOString() : null, fonte: 'ExchangeRate-API' };
  if (!v.usd) throw new Error('open.er-api.com sem USD');
  return v;
}
async function lerCambio() {
  try { return await lerCambioAwesome(); } catch (e1) {
    try { return await lerCambioErApi(); } catch (e2) { throw new Error(`${e1.message} · ${e2.message}`); }
  }
}

// Mar: Open-Meteo Marine (grátis, sem chave, licença CC BY 4.0 → o app cita a fonte).
// Desde 05/12/2026 a WeatherAPI (plano Free, depois do teste Business) não entrega mais ondas por hora nem marés.
// Uma chamada só para os 5 pontos. A maré sai dos picos e vales do nível do mar (modelo, por hora, com interpolação).
const RUMO16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const rumo16 = (g) => (g == null ? null : RUMO16[Math.round(((g % 360) + 360) % 360 / 22.5) % 16]);
export function eventosMare(tempos, nivel) {
  const ev = [];
  for (let i = 1; i < nivel.length - 1; i++) {
    const [a, b, c] = [nivel[i - 1], nivel[i], nivel[i + 1]];
    if (a == null || b == null || c == null) continue;
    const alta = b > a && b >= c, baixa = b < a && b <= c;
    if (!alta && !baixa) continue;
    const den = a - 2 * b + c; const off = den ? Math.max(-0.5, Math.min(0.5, (a - c) / (2 * den))) : 0; // vértice da parábola
    const t = new Date(new Date(tempos[i] + ':00' + TZ).getTime() + off * 36e5);
    const tipo = alta ? 'alta' : 'baixa';
    if (ev.length && ev[ev.length - 1].tipo === tipo) continue; // ruído: dois picos seguidos do mesmo tipo
    ev.push({ t: new Date(t.getTime() - 3 * 36e5).toISOString().slice(0, 19) + TZ, tipo, m: Math.round((b + ((c - a) / 2) * off + (den / 2) * off * off) * 100) / 100 });
  }
  return ev;
}
async function lerMar(E, agora) {
  const ids = Object.keys(PONTOS_MAR);
  const la = ids.map((k) => PONTOS_MAR[k].split(',')[0]).join(','), lo = ids.map((k) => PONTOS_MAR[k].split(',')[1]).join(',');
  const campos = 'wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period,sea_surface_temperature,sea_level_height_msl';
  const j = await json(`https://marine-api.open-meteo.com/v1/marine?latitude=${la}&longitude=${lo}&hourly=${campos}&timezone=America%2FSao_Paulo&forecast_days=${DIAS_PREVISAO}&past_days=1`, 10000); // ontem fecha a curva da maré de madrugada
  const lista = Array.isArray(j) ? j : [j];
  const local = new Date(agora.getTime() - 3 * 36e5).toISOString(); const hojeData = local.slice(0, 10);
  const reg = {}; let leste = null;
  lista.forEach((p, n) => {
    const h = p.hourly; if (!h?.time?.length) return;
    const k = ids[n];
    const i = Math.max(0, h.time.findIndex((t) => t >= local.slice(0, 13))); // hora local atual
    const hoje = h.time.map((t, x) => (t.startsWith(hojeData) ? x : -1)).filter((x) => x >= 0);
    const onda = (x) => r1(h.wave_height[x] ?? h.swell_wave_height[x] ?? 0);
    reg[k] = {
      onda_m: onda(i), onda_max_hoje: r1(Math.max(...hoje.map(onda))), agua_c: Math.round(h.sea_surface_temperature[i] ?? NaN) || null,
      swell_dir: rumo16(h.swell_wave_direction[i] ?? h.wave_direction[i]), swell_grau: h.swell_wave_direction[i] ?? h.wave_direction[i] ?? null,
      periodo_s: Math.round(h.swell_wave_period[i] ?? h.wave_period[i] ?? 0),
    };
    if (k === 'leste') leste = h;
  });
  if (!reg.norte || !reg.leste || !reg.sul) throw new Error('Open-Meteo Marine sem dados da Ilha');
  const vals = ['norte', 'leste', 'sul'].map((k) => reg[k].onda_m); // número geral = só a Ilha (como antes)
  const datas = [...new Set(leste.time.map((t) => t.slice(0, 10)))].filter((d) => d >= hojeData);
  // Onda máxima de cada dia no ponto leste da Ilha; dia sem nenhum valor do modelo = null (o app não mostra).
  const dias = datas.map((d) => {
    const v = leste.time.map((t, x) => (t.startsWith(d) ? leste.wave_height[x] : null)).filter((x) => x != null);
    return { data: d, onda_max: v.length ? r1(Math.max(...v)) : null };
  });
  return {
    onda_m: Math.max(...vals), regioes: reg, regioes_iguais: new Set(vals).size === 1,
    agua_c: reg.leste.agua_c, mare: { eventos: eventosMare(leste.time, leste.sea_level_height_msl), fonte: 'Open-Meteo', modelo: true }, dias,
    fonte: 'Open-Meteo',
  };
}

function estadoTransito(vel, livre, fechado) {
  if (fechado) return 'fechado';
  const r = livre ? vel / livre : 1;
  return r >= 0.85 ? 'livre' : r >= 0.6 ? 'moderado' : r >= 0.35 ? 'pesado' : 'parado';
}
async function lerTransito(E) {
  const leituras = await Promise.all(TRECHOS.map(async (t) => {
    try {
      const j = await json(`https://api.tomtom.com/traffic/services/4/flowSegmentData/relative0/14/json?point=${t.ponto[0]},${t.ponto[1]}&unit=KMPH&key=${E.TOMTOM_KEY}`, 8000);
      const f = j.flowSegmentData; const c = f.coordinates.coordinate;
      const km = c.reduce((s, p, i) => (i ? s + Math.hypot((p.latitude - c[i - 1].latitude) * 111.2, (p.longitude - c[i - 1].longitude) * 98.6) : 0), 0);
      const atraso = Math.max(0, f.currentTravelTime - f.freeFlowTravelTime);
      return {
        id: t.id, via: t.via, de: t.de, para: t.para, regiao: t.regiao, km: r1(km),
        vel: f.currentSpeed, vel_livre: f.freeFlowSpeed, tempo_s: f.currentTravelTime, tempo_livre_s: f.freeFlowTravelTime,
        atraso_min: Math.round(atraso / 60), estado: estadoTransito(f.currentSpeed, f.freeFlowSpeed, f.roadClosure),
        confianca: f.confidence, fechado: !!f.roadClosure,
        // traçado simplificado (até ~24 pontos) para desenhar a via no mapa do app
        linha: c.filter((_, i) => i % Math.max(1, Math.ceil(c.length / 24)) === 0 || i === c.length - 1)
          .map((p) => [Math.round(p.latitude * 1e4) / 1e4, Math.round(p.longitude * 1e4) / 1e4]),
      };
    } catch (e) { return { id: t.id, erro: String(e.message || e) }; }
  }));
  const ok = leituras.filter((x) => !x.erro);
  if (!ok.length) throw new Error('TomTom sem resposta em nenhum trecho');
  const inc = await lerIncidentes(E).catch((e) => ({ erro: String(e.message || e) }));
  return { trechos: ok, falharam: leituras.filter((x) => x.erro).map((x) => x.id), incidentes: inc.erro ? null : inc, incidentes_erro: inc.erro || null };
}

// Incidentes (TomTom v5). A API não aceita pt-BR: o texto vem em inglês e o app traduz pela categoria.
const CAT_INC = { 1: 'acidente', 3: 'perigo', 6: 'congestionamento', 7: 'faixa', 8: 'fechada', 9: 'obras', 11: 'alagamento', 14: 'quebrado' };
const BBOX_INC = '-48.75,-27.95,-48.35,-27.08'; // Palhoça a Porto Belo e Bombinhas (até a divisa com Itapema)
async function lerIncidentes(E) {
  const campos = '{incidents{type,geometry{type,coordinates},properties{iconCategory,magnitudeOfDelay,events{description,code},startTime,endTime,from,to,length,delay,roadNumbers}}}';
  const j = await json(`https://api.tomtom.com/traffic/services/5/incidentDetails?key=${E.TOMTOM_KEY}&bbox=${BBOX_INC}&fields=${encodeURIComponent(campos)}&language=en-GB&timeValidityFilter=present`, 9000);
  const pt = (c) => [Math.round(c[1] * 1e4) / 1e4, Math.round(c[0] * 1e4) / 1e4];
  const todos = (j.incidents || []).map((x) => {
    const p = x.properties || {}, g = x.geometry || {};
    const cs = g.type === 'Point' ? [g.coordinates] : (g.coordinates || []);
    if (!cs.length) return null;
    return {
      tipo: CAT_INC[p.iconCategory] || 'outro', cat: p.iconCategory, mag: p.magnitudeOfDelay ?? 0,
      atraso_min: Math.round((p.delay || 0) / 60), km: r1((p.length || 0) / 1000),
      de: p.from || null, para: p.to || null, vias: p.roadNumbers || [],
      inicio: p.startTime || null, fim: p.endTime || null,
      ponto: pt(cs[Math.floor(cs.length / 2)]),
      linha: cs.filter((_, i) => i % Math.max(1, Math.ceil(cs.length / 16)) === 0 || i === cs.length - 1).map(pt),
    };
  }).filter(Boolean);
  // Rua de bairro fechada por obra longa (sem número de rodovia, menos de 500 m, sem atraso) só polui: fica de fora.
  // Congestionamento em rua sem número de rodovia só entra com 5 min ou mais de atraso.
  const relevante = (i) => (i.vias.length ? i.atraso_min >= 2 || i.tipo !== 'congestionamento' : i.atraso_min >= 5 || (i.km >= 0.5 && i.tipo !== 'congestionamento'))
    || ['acidente', 'alagamento', 'perigo', 'quebrado'].includes(i.tipo);
  const peso = (i) => (i.tipo === 'acidente' ? 50 : 0) + (i.tipo === 'fechada' && i.vias.length ? 40 : 0) + (i.vias.length ? 10 : 0) + i.atraso_min * 2 + i.mag;
  return todos.filter(relevante).sort((a, b) => peso(b) - peso(a)).slice(0, 25);
}

// Rotas a partir do Centro: de manhã a ida (Centro → praia), depois das 15 h a volta (praia → Centro).
// prazo = hora (ms) em que a rodada para de pedir rotas novas (orçamento de tempo da função, ver montarEstado).
// Uma rota por destino: soma as pernas entre o Centro e ele (na volta a rota começa no destino mais distante).
export function rotasDoGrupo(grupo, r, volta) {
  return grupo.map((d, k) => {
    const pernas = grupo.length === 1 ? [{ summary: r.summary }] : volta ? r.legs.slice(grupo.length - 1 - k) : r.legs.slice(0, k + 1);
    const soma = (f) => pernas.reduce((a, l) => a + (l.summary[f] || 0), 0);
    const usual = pernas.every((l) => l.summary.historicTrafficTravelTimeInSeconds) ? soma('historicTrafficTravelTimeInSeconds') : 0;
    return {
      id: d.id, nome: d.nome, km: r1(soma('lengthInMeters') / 1000),
      min: Math.round(soma('travelTimeInSeconds') / 60), livre_min: Math.round(soma('noTrafficTravelTimeInSeconds') / 60),
      usual_min: usual ? Math.round(usual / 60) : null, atraso_min: Math.round(soma('trafficDelayInSeconds') / 60),
    };
  });
}
async function lerRotas(E, hora, { prazo = Infinity, anteriores = [] } = {}) {
  const volta = hora >= 15;
  const fmt = (p) => `${p[0]},${p[1]}`;
  // Em série: a cota grátis do Routing limita requisições por segundo (7 em paralelo dava 429 em 2).
  const res = [];
  let parcial = false;
  for (const grupo of GRUPOS_ROTAS) {
    if (Date.now() > prazo) { parcial = true; break; }
    try {
      const pontos = [ORIGEM_ROTAS, ...grupo.map((r) => r.ponto)];
      if (volta) pontos.reverse();
      const j = await json(`https://api.tomtom.com/routing/1/calculateRoute/${pontos.map(fmt).join(':')}/json?key=${E.TOMTOM_KEY}&traffic=true&computeTravelTimeFor=all&routeType=fastest`, 9000);
      res.push(...rotasDoGrupo(grupo, j.routes[0], volta));
    } catch (e) { for (const r of grupo) res.push({ id: r.id, erro: String(e.message || e) }); }
  }
  const ok = res.filter((x) => !x.erro);
  if (!ok.length) throw new Error(parcial ? 'TomTom Routing: prazo da rodada esgotado' : 'TomTom Routing sem resposta');
  // rodada cortada pelo prazo: as rotas que faltaram ficam com a leitura anterior (mesmo sentido)
  const novas = new Map(ok.map((v) => [v.id, v]));
  const velhas = new Map(anteriores.map((v) => [v.id, v]));
  const rotas = parcial ? ROTAS.map((r) => novas.get(r.id) || velhas.get(r.id)).filter(Boolean) : ok;
  return { sentido: volta ? 'volta' : 'ida', origem: 'Centro', rotas, ...(parcial ? { parcial: true } : {}) };
}

// Corredores: uma rota por via; os trechos lentos (sectionType=traffic) viram linhas próprias no mapa.
const amostrar = (pts, max) => pts.filter((_, i) => i % Math.max(1, Math.ceil(pts.length / max)) === 0 || i === pts.length - 1)
  .map((p) => [Math.round(p.latitude * 1e4) / 1e4, Math.round(p.longitude * 1e4) / 1e4]);
const CAT_LENTO = { JAM: 'congestionamento', ROAD_WORK: 'obras', ROAD_CLOSURE: 'fechada', OTHER: 'outro' };
// Leitura ENCADEADA (16/12/2026): uma chamada da TomTom Routing lê várias vias vizinhas. Os pontos de todas as vias da
// cadeia vão em sequência como waypoints; cada perna (leg) entre dois waypoints traz o próprio resumo (tempo com e sem
// trânsito, habitual), então a via soma só as pernas dela e ignora a perna de ligação até a via seguinte.
// Testado em 16/12/2026 contra a leitura avulsa: mesma distância ao metro em 5 de 6 vias. A exceção é quando a ligação
// chega ao início da via pelo sentido contrário e a rota faz retorno: a distância da via foge da referência `m`
// (metros, leitura avulsa) e a via é relida sozinha na mesma rodada (ou fica marcada `solo` na lista).
// Os índices de ponto dos trechos lentos contam o ponto de junção repetido em cada perna (TRAVEL_MODE 0..soma-1), igual ao flatMap.
// A TomTom calcula cada perna com o trânsito da hora em que o carro chegaria lá (as últimas vias de uma cadeia usam o
// trânsito previsto). Medido em 16/12/2026 às 10h, em 3 cadeias de 42 a 51 min de rota: o tempo de cada via encadeada
// bateu com a leitura avulsa (0 a 1 min de diferença); as diferenças grandes vieram só de retorno na ligação, que a
// conferência de distância pega. Teto por distância: vias + ligações em linha reta × 1,4.
export const CADEIA_MAX_VIAS = 8;
export const CADEIA_MAX_KM = 38;
const SOLO_KM = 15; // via longa (Contorno, BR-101 até GCR) vai sempre sozinha
// pares que precisam ser lidos na MESMA rodada (comparação ao vivo do bloco "Vías alternativas" de GCR)
export const JUNTOS = [['sj-contorno', 'sj-br101gcr']];
const kmEntre = (p, q) => {
  const R = 6371, rad = Math.PI / 180, dLa = (q[0] - p[0]) * rad, dLo = (q[1] - p[1]) * rad;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(p[0] * rad) * Math.cos(q[0] * rad) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const kmVia = (c) => (c.m ? c.m / 1000 : kmEntre(c.a, c.meio || c.b) + (c.meio ? kmEntre(c.meio, c.b) : 0));
// Agrupa as vias em cadeias pela ligação mais curta (fim de uma → início da próxima, no sentido em que a via é lida:
// à tarde as idaVolta vão de b para a). À tarde (volta) as vias soloVolta saem das cadeias e vão sozinhas. Determinístico:
// a mesma lista dá sempre as mesmas cadeias, e o par de JUNTOS cai na mesma paridade (lido na mesma rodada).
export function montarCadeias(lista = CORREDORES, { volta = false } = {}) {
  const ini = (c) => (volta && c.idaVolta ? c.b : c.a), fimDe = (c) => (volta && c.idaVolta ? c.a : c.b);
  const sozinhas = lista.filter((c) => c.solo || (volta && c.soloVolta) || kmVia(c) > SOLO_KM);
  // Fusão pela menor ligação (24/12/2026): cada via começa como uma cadeia; as ligações (fim de uma → início de outra) são
  // testadas da mais curta para a mais longa e unem duas cadeias enquanto couber no teto. Contra o "vizinho mais próximo"
  // de antes, dá menos chamadas e rotas mais curtas (o trânsito das últimas vias fica mais perto do de agora).
  const resto = lista.filter((c) => !sozinhas.includes(c));
  const cad = new Map(resto.map((c) => [c, { vias: [c], km: kmVia(c) }]));
  const pares = resto.flatMap((x, p) => resto.map((y, q) => ({ x, y, p, q, d: x === y ? Infinity : kmEntre(fimDe(x), ini(y)) * 1.4 })))
    .filter((l) => l.d < CADEIA_MAX_KM).sort((u, v) => u.d - v.d || u.p - v.p || u.q - v.q);
  for (const { x, y, d } of pares) {
    const A = cad.get(x), B = cad.get(y);
    if (A === B || A.vias.at(-1) !== x || B.vias[0] !== y) continue;
    if (A.vias.length + B.vias.length > CADEIA_MAX_VIAS || A.km + d + B.km > CADEIA_MAX_KM) continue;
    A.vias.push(...B.vias); A.km += d + B.km;
    for (const v of B.vias) cad.set(v, A);
  }
  const cadeias = [...new Set(cad.values())].map((g) => g.vias);
  for (const c of sozinhas) cadeias.push([c]);
  // JUNTOS: a 2ª via do par vai para uma posição de mesma paridade da 1ª (troca com a cadeia que estava lá)
  for (const [x, y] of JUNTOS) {
    const ix = cadeias.findIndex((cd) => cd.some((c) => c.id === x)), iy = cadeias.findIndex((cd) => cd.some((c) => c.id === y));
    if (ix < 0 || iy < 0 || ix % 2 === iy % 2) continue;
    const alvo = iy + 1 < cadeias.length ? iy + 1 : iy - 1;
    if (alvo === ix) continue;
    [cadeias[iy], cadeias[alvo]] = [cadeias[alvo], cadeias[iy]];
  }
  return cadeias;
}
// Metade FIXA de cada via (0 ou 1), dada pela paridade da cadeia da MANHÃ. À tarde as cadeias se refazem DENTRO de cada
// metade: uma via nunca troca de metade às 15 h (antes, o reagrupamento da tarde deixava 15 vias até 144 min sem leitura,
// e o app descarta via com mais de 120 min — achado da revisão de 16/12/2026).
const metadeFixa = (lista) => new Map(montarCadeias(lista).flatMap((cad, i) => cad.map((c) => [c.id, i % 2])));
// Vias `raro` (rua de bairro que só dá para ler avulsa: 1 chamada inteira cada) entram em ciclos alternados: metade delas
// por ciclo (24/12/2026, para caber Tijucas, Porto Belo e Bombinhas na cota). ciclo = null devolve todas.
export function cadeiasDaVez(metade, { volta = false, lista = CORREDORES, ciclo = null } = {}) {
  const M = metadeFixa(lista);
  const daMetade = lista.filter((c) => M.get(c.id) === metade);
  const cads = volta ? montarCadeias(daMetade, { volta }) : montarCadeias(lista).filter((_, i) => i % 2 === metade);
  if (ciclo == null) return cads;
  const raras = lista.filter((c) => c.raro).map((c) => c.id);
  return cads.filter((cd) => !(cd.length === 1 && cd[0].raro) || raras.indexOf(cd[0].id) % 2 === ciclo);
}
// a via lida na cadeia vale se a distância bate com a leitura avulsa (sem referência, não há como conferir: vale).
// `mv` = referência da VOLTA das vias idaVolta (o caminho de volta pode ser outro: binário, mão única).
export const distanciaConfere = (c, metros, inverte = false) => {
  const ref = inverte ? c.mv ?? c.m : c.m;
  return !ref || Math.abs(metros - ref) <= Math.max(150, 0.12 * ref);
};

// Lê uma cadeia (1 chamada) e devolve uma via por corredor; `desvio: true` quando a distância não confere.
export function viasDaRota(cadeia, r, { volta, agora }) {
  const offs = []; let o = 0;
  for (const l of r.legs) { offs.push(o); o += l.points.length; }
  const P = r.legs.flatMap((l) => l.points);
  const secs = (r.sections || []).filter((x) => x.sectionType === 'TRAFFIC' && x.endPointIndex > x.startPointIndex);
  let w = 0;
  return cadeia.map((c, k) => {
    const inverte = c.idaVolta && volta;
    const n = [c.a, c.meio, c.b].filter(Boolean).length - 1; // pernas da via
    const w0 = w; w += n + (k < cadeia.length - 1 ? 1 : 0); // + a perna de ligação até a próxima via
    const pernas = r.legs.slice(w0, w0 + n);
    const soma = (f) => pernas.reduce((a, l) => a + (l.summary[f] || 0), 0);
    const tempo = soma('travelTimeInSeconds'), metros = soma('lengthInMeters');
    const livre = soma('noTrafficTravelTimeInSeconds') || tempo;
    const usual = pernas.every((l) => l.summary.historicTrafficTravelTimeInSeconds) ? soma('historicTrafficTravelTimeInSeconds') : 0;
    const i0 = offs[w0], i1 = offs[w0 + n - 1] + pernas.at(-1).points.length - 1;
    const razao = livre / Math.max(1, tempo);
    // trecho lento que sai da via (entra na ligação ou na via vizinha): a linha é recortada e o atraso, rateado pela
    // fração de pontos que cai dentro da via (senão a mesma lentidão contaria inteira nas duas vias)
    const lentos = secs.filter((x) => x.endPointIndex > i0 && x.startPointIndex < i1).map((x) => {
      const de = Math.max(i0, x.startPointIndex), ate = Math.min(i1, x.endPointIndex);
      const fracao = (ate - de) / (x.endPointIndex - x.startPointIndex);
      return {
        tipo: CAT_LENTO[x.simpleCategory] || 'outro', vel: x.effectiveSpeedInKmh ?? null, atraso_min: Math.round(((x.delayInSeconds || 0) * fracao) / 60),
        mag: x.magnitudeOfDelay ?? 0, linha: amostrar(P.slice(de, ate + 1), 14),
      };
    }).filter((x) => x.linha.length > 1);
    return {
      id: c.id, cidade: c.cidade, via: c.via, de: inverte ? c.para : c.de || null, para: inverte ? c.de : c.para || null, bairro: c.bairro || null,
      praia: !!c.praia, rodovia: !!c.rodovia, sentido: c.idaVolta ? (inverte ? 'volta' : 'ida') : 'fixo',
      km: r1(metros / 1000), min: Math.round(tempo / 60), livre_min: Math.round(livre / 60),
      usual_min: usual ? Math.round(usual / 60) : null,
      atraso_min: Math.round(Math.max(0, soma('trafficDelayInSeconds')) / 60),
      estado: lentos.some((x) => x.tipo === 'fechada') ? 'fechado' : razao >= 0.85 ? 'livre' : razao >= 0.6 ? 'moderado' : razao >= 0.35 ? 'pesado' : 'parado',
      linha: amostrar(P.slice(i0, i1 + 1), 40), lentos, lido_em: agora.toISOString(), ...(c.raro ? { raro: true } : {}),
      ...(cadeia.length > 1 && !distanciaConfere(c, metros, inverte) ? { desvio: true } : {}),
    };
  });
}

// Cada rodada lê só METADE das cadeias (pares ou ímpares, alternando) e guarda a outra metade da rodada anterior:
// cabe na cota de Routing e no tempo da função. Cada via leva o próprio `lido_em`.
async function lerCorredores(E, hora, { metade = 0, ciclo = null, anteriores = [], agora = new Date(), prazo = Infinity } = {}) {
  const volta = hora >= 15;
  const fmt = (p) => `${p[0]},${p[1]}`;
  const res = [];
  let parcial = false, chamadas = 0;
  // A cota grátis limita chamadas por segundo: 8 de 20 deram 429 sem pausa (06/12/2026). Pausa curta + 1 nova tentativa.
  const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
  const pedir = async (u) => { chamadas++; try { return await json(u, 9000); } catch (e) { if (!/ 429$/.test(e.message) || Date.now() > prazo) throw e; await pausa(1100); return json(u, 9000); } };
  const ler = async (cadeia) => {
    const pts = cadeia.flatMap((c) => (c.idaVolta && volta ? [c.b, c.meio, c.a] : [c.a, c.meio, c.b]).filter(Boolean)).map(fmt).join(':');
    const j = await pedir(`https://api.tomtom.com/routing/1/calculateRoute/${pts}/json?key=${E.TOMTOM_KEY}&traffic=true&computeTravelTimeFor=all&routeType=fastest&sectionType=traffic`);
    return viasDaRota(cadeia, j.routes[0], { volta, agora });
  };
  const daVez = cadeiasDaVez(metade, { volta, ciclo });
  const reler = [];
  for (const cadeia of daVez) {
    if (Date.now() > prazo) { parcial = true; break; } // orçamento de tempo da rodada: grava o que já leu
    if (chamadas) await pausa(260);
    try {
      for (const v of await ler(cadeia)) {
        if (v.desvio) reler.push(cadeia.find((c) => c.id === v.id)); else res.push(v);
      }
    } catch (e) { for (const c of cadeia) res.push({ id: c.id, erro: String(e.message || e) }); }
  }
  // a via que fugiu da distância de referência na cadeia é relida sozinha (se ainda houver tempo); sem tempo, fica a anterior
  for (const c of reler) {
    if (Date.now() > prazo) { parcial = true; break; }
    await pausa(260);
    try { res.push(...await ler([c])); } catch (e) { res.push({ id: c.id, erro: String(e.message || e) }); }
  }
  const ok = res.filter((x) => !x.erro);
  if (!ok.length) throw new Error(parcial ? 'TomTom Routing (corredores): prazo da rodada esgotado' : 'TomTom Routing (corredores) sem resposta');
  // junta com o que veio da rodada anterior (só vias que ainda existem e não foram lidas agora), na ordem de CORREDORES
  const novas = new Map(ok.map((v) => [v.id, v]));
  const velhas = new Map(anteriores.map((v) => [v.id, v]));
  const vias = CORREDORES.map((c) => novas.get(c.id) || velhas.get(c.id)).filter(Boolean);
  return { vias, metade, ciclo, chamadas, relidas: reler.map((c) => c.id), falharam: res.filter((x) => x.erro).map((x) => x.id), ...(parcial ? { parcial: true } : {}) };
}

const COR_INMET = { 'Perigo Potencial': 'amarelo', 'Perigo': 'laranja', 'Grande Perigo': 'vermelho' };
async function lerInmet(agora) {
  const a = await json('https://apiprevmet3.inmet.gov.br/avisos/ativos', 12000);
  const lista = [...(a.hoje || []), ...(a.futuro || [])].filter((x) => String(x.geocodes || '').split(',').includes(GEOCODE_FLORIPA));
  const vistos = new Set();
  return lista.map((x) => ({
    id: x.id_aviso, evento: x.descricao, nivel: COR_INMET[x.severidade] || 'amarelo',
    inicio: `${x.data_inicio.slice(0, 10)}T${x.hora_inicio === '24:00' ? '23:59' : x.hora_inicio}:00${TZ}`,
    fim: `${x.data_fim.slice(0, 10)}T${x.hora_fim === '24:00' ? '23:59' : x.hora_fim}:00${TZ}`,
  })).filter((x) => new Date(x.fim) > agora && !vistos.has(x.id) && vistos.add(x.id))
    .sort((p, q) => p.inicio.localeCompare(q.inicio));
}

// ---------- Supabase (REST com a chave secreta; só no servidor) ----------
function sb(E) {
  const url = (E.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const chave = (E.SUPABASE_SECRET_KEY || '').trim();
  if (!url || !chave) return null;
  return async (caminho, { method = 'GET', body, prefer } = {}) => {
    const r = await fetch(`${url}/rest/v1/${caminho}`, {
      method, signal: espera(8000),
      headers: { apikey: chave, 'content-type': 'application/json', 'user-agent': 'sc-explorer-coletor/1.0', ...(prefer ? { prefer } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw new Error(`supabase ${caminho.split('?')[0]} ${r.status}: ${(await r.text()).slice(0, 160)}`);
    return r.status === 204 ? null : r.json().catch(() => null);
  };
}

// Monta o estado. `anterior` (opcional) cobre as seções que falharem agora.
// Cadência adaptativa. Cota grátis da TomTom é MENSAL e por API (docs.tomtom.com/pricing, conferido em 05/12/2026):
// Flow 20 mil, Incidents 2,5 mil, Routing 20 mil. Com 14 trechos: trânsito a cada 24 min das 9 h às 19 h, a cada 36 min
// no resto do dia e a cada 3 h de madrugada (~16,8 mil Flow e ~1,2 mil Incidents por mês); rotas a cada 36 min de dia
// (~4,6 mil, a cada 48 min de dia desde 07/12); corredores (134 vias desde 24/12, também Routing, ENCADEADAS: ~50 chamadas
// de manhã e ~49 à tarde cobrem todas; METADE das cadeias por rodada, alternando) a cada 36 min das 9 h às 19 h e a cada
// 48 min das 7 h às 9 h e das 19 h às 22 h, nunca junto com as rotas. Routing somado em 30 dias (scripts/simular-cota.mjs):
// 47 vias avulsas = 18.015 (09/12); 134 vias + 9 rotas = ~18,6 mil de 20 mil (24/12). Refazer a conta ao mudar as vias.
// Cada `npm run coletar` local também gasta (até 29 chamadas de Routing). Câmbio de hora em hora.
// A função roda a cada 12 min: o limiar decide quem lê de novo.
const idade = (sec, agora) => (sec?.lido_em ? (agora - new Date(sec.lido_em)) / 6e4 : Infinity);
const desde = (iso, agora) => (iso ? (agora - new Date(iso)) / 6e4 : Infinity);
// Orçamento de tempo da rodada: a função tem 60 s (vercel.json); depois de 40 s as leituras em série (rotas e
// corredores) param e a rodada grava o que tem (falhas.<seção> = 'parcial').
export const PRAZO_RODADA_MS = 40e3;
export function planoDaRodada(anterior, agora) {
  const local = new Date(agora.getTime() - 3 * 36e5); const h = local.getUTCHours();
  const madrugada = h >= 23 || h < 6, pico = h >= 9 && h < 19;
  // 24/12/2026: cedo (6–8 h) e à noite (20–23 h) os tempos de viagem são relidos a cada 96 min; no resto do dia, a cada 48
  const rotas = !madrugada && idade(anterior?.rotas, agora) >= (h < 8 || h >= 20 ? 94 : 46);
  return {
    hora: h,
    transito: idade(anterior?.transito, agora) >= (madrugada ? 175 : pico ? 22 : 34),
    rotas,
    // nunca na mesma rodada das rotas: 20 chamadas em série já ocupam boa parte do tempo da função (60 s, vercel.json)
    corredores: !rotas && h >= 7 && h < 22 && idade(anterior?.corredores, agora) >= (pico ? 34 : 46),
    // de hora em hora; a FALHA também espera 1 h (antes, o 429 da AwesomeAPI era repetido a cada 12 min)
    cambio: idade(anterior?.cambio, agora) >= 55 && desde(anterior?.cambio_tentado_em, agora) >= 55,
  };
}

export async function montarEstado(E, { anterior = null, agora = new Date(), prazo = Date.now() + PRAZO_RODADA_MS } = {}) {
  const t0 = Date.now();
  const plano = planoDaRodada(anterior, agora);
  const pular = Promise.resolve(null);
  // rotas e corredores usam a mesma API (Routing): em série entre si, para não estourar o limite por segundo
  const routing = (async () => {
    const sentido = plano.hora >= 15 ? 'volta' : 'ida';
    const rotasAnt = anterior?.rotas?.sentido === sentido ? anterior.rotas.rotas || [] : [];
    const ro = plano.rotas ? await lerRotas(E, plano.hora, { prazo, anteriores: rotasAnt }).then((v) => ({ v }), (e) => ({ e })) : { v: null };
    const metade = ((anterior?.corredores?.metade ?? 1) + 1) % 2;
    const ciclo = metade === 0 ? ((anterior?.corredores?.ciclo ?? 1) + 1) % 2 : anterior?.corredores?.ciclo ?? 0; // vira a cada 2 rodadas
    const co = plano.corredores ? await lerCorredores(E, plano.hora, { metade, ciclo, anteriores: anterior?.corredores?.vias || [], agora, prazo }).then((v) => ({ v }), (e) => ({ e })) : { v: null };
    return { ro, co };
  })();
  const falhas = {};
  const [clima, mar, transito, inmet, zonas, cambio, rt] = await Promise.allSettled([
    lerClima(E, agora), lerMar(E, agora), plano.transito ? lerTransito(E) : pular, lerInmet(agora), lerZonas(E, agora, falhas, anterior?.pluviometros),
    plano.cambio ? lerCambio() : pular, routing,
  ]);
  const comoRes = (x) => (x.e ? { status: 'rejected', reason: x.e } : { status: 'fulfilled', value: x.v });
  const rotas = comoRes(rt.value.ro), corredores = comoRes(rt.value.co);
  const pegar = (nome, res, transformar = (v) => v) => {
    if (res.status === 'fulfilled') return res.value === null ? anterior?.[nome] || null : { ...transformar(res.value), lido_em: agora.toISOString() };
    falhas[nome] = String(res.reason?.message || res.reason).slice(0, 200);
    return anterior?.[nome] || null;
  };
  const estado = {
    versao: 2, fonte: 'real', atualizado: agora.toISOString(),
    clima: climaDoCentro(pegar('clima', clima), zonas.status === 'fulfilled' ? zonas.value.zonas.centro : null),
    mar: pegar('mar', mar),
    transito: pegar('transito', transito, (v) => ({ trechos: v.trechos, falharam: v.falharam, incidentes: v.incidentes, incidentes_erro: v.incidentes_erro })),
    zonas: pegar('zonas', zonas, (v) => v.zonas),
    pluviometros: zonas.status === 'fulfilled' ? zonas.value.cemaden : anterior?.pluviometros || [], // última leitura do Cemaden (reserva da próxima rodada)
    rotas: pegar('rotas', rotas),
    corredores: pegar('corredores', corredores),
    cambio: pegar('cambio', cambio),
    avisos_inmet: inmet.status === 'fulfilled' ? inmet.value : (falhas.avisos_inmet = String(inmet.reason?.message || inmet.reason), anterior?.avisos_inmet || []),
    balneabilidade: anterior?.balneabilidade || null,
    cambio_tentado_em: plano.cambio ? agora.toISOString() : anterior?.cambio_tentado_em || null,
    falhas,
  };
  // leitura cortada pelo prazo: a seção foi gravada com o que deu para ler, mas fica registrada
  for (const k of ['rotas', 'corredores']) if (estado[k]?.parcial && estado[k].lido_em === estado.atualizado && !falhas[k]) falhas[k] = 'parcial';
  // o que esta rodada leu de fato (as outras seções seguem com a leitura anterior, de propósito)
  const leu = ['clima', 'mar', 'inmet', 'zonas', ...['transito', 'rotas', 'corredores', 'cambio'].filter((k) => plano[k])];
  return { estado, ms: Date.now() - t0, plano, leu };
}

// Rodada completa: lê o anterior, monta, grava estado + leituras + registro da coleta.
export async function coletar(E, { log = console.log, anterior: anteriorLocal = null } = {}) {
  const db = sb(E);
  let anterior = null;
  if (db) anterior = (await db('estado?id=eq.1&select=dados').catch(() => null))?.[0]?.dados || null;
  if (!anterior && anteriorLocal?.fonte === 'real') anterior = anteriorLocal;
  const { estado, ms, leu } = await montarEstado(E, { anterior });
  // `leu` explica a tabela coletas: rodada sem 'transito' grava leituras: 0 de propósito (o trânsito relê a cada
  // 22 min no pico, 34 fora dele e 175 de madrugada; o coletor roda a cada 12 min).
  const gravacao = { estado: false, leituras: 0, leu };
  estado.push_enviados = anterior?.push_enviados || {};
  estado.push_adiados = anterior?.push_adiados || {}; // segurados pelo silêncio das 22h às 7h (api/_lib/push.mjs)
  estado.push_dia = anterior?.push_dia || null; // rodadas do dia com aviso entregue (teto sem a migration 008)
  const gravarEstado = () => db('estado', { method: 'POST', body: { id: 1, dados: estado, atualizado_em: estado.atualizado }, prefer: 'resolution=merge-duplicates,return=minimal' });
  if (db) {
    // relatos "¿Cómo está ahí?" das últimas 3 h, resumidos por praia (o app lê junto com o estado)
    try {
      const tres = new Date(Date.now() - 3 * 36e5).toISOString();
      estado.relatos = { praias: resumirRelatos(await db(`relatos?select=praia,lotacao,mar,aguaviva,em&em=gte.${tres}&limit=3000`) || []), lido_em: estado.atualizado };
    } catch (e) { estado.relatos = anterior?.relatos || null; estado.falhas.relatos = String(e.message || e).slice(0, 160); }
    try {
      // 1º o estado (clima, mar e trânsito nunca ficam presos atrás do push), depois as leituras
      await gravarEstado();
      gravacao.estado = true;
      const novas = (estado.transito?.trechos || []).filter((t) => estado.transito.lido_em === estado.atualizado)
        .map((t) => ({ trecho: t.id, lido_em: estado.atualizado, vel_kmh: t.vel, vel_livre_kmh: t.vel_livre, tempo_s: t.tempo_s, tempo_livre_s: t.tempo_livre_s, atraso_s: t.tempo_s - t.tempo_livre_s, confianca: t.confianca, fechado: t.fechado }));
      if (novas.length) { await db('leituras_transito', { method: 'POST', body: novas, prefer: 'return=minimal' }); gravacao.leituras = novas.length; }
    } catch (e) { gravacao.erro = String(e.message || e); }
    // avisos no celular (regras + sem repetição + silêncio das 22h às 7h + teto diário), DEPOIS do estado gravado
    try {
      const marca = () => JSON.stringify([estado.push_enviados, estado.push_adiados, estado.push_dia]);
      const antes = marca();
      const { enviados, adiados, dia, res } = await enviarAvisos(E, db, estado, anterior);
      estado.push_enviados = enviados; estado.push_adiados = adiados; estado.push_dia = dia; gravacao.push = res;
      if (gravacao.estado && marca() !== antes) await gravarEstado(); // guarda as chaves enviadas/adiadas (sem repetição)
    } catch (e) { gravacao.push = { erro: String(e.message || e).slice(0, 160) }; }
    try {
      await db('coletas', { method: 'POST', body: { ok: !Object.keys(estado.falhas).length, duracao_ms: ms, erro: Object.keys(estado.falhas).length ? JSON.stringify(estado.falhas).slice(0, 500) : null, detalhes: gravacao }, prefer: 'return=minimal' });
      if (new Date().getUTCHours() === 7 && new Date().getUTCMinutes() < 12) {
        await db(`coletas?em=lt.${new Date(Date.now() - 30 * 864e5).toISOString()}`, { method: 'DELETE', prefer: 'return=minimal' }).catch(() => {});
        await db(`relatos?em=lt.${new Date(Date.now() - 2 * 864e5).toISOString()}`, { method: 'DELETE', prefer: 'return=minimal' }).catch(() => {});
        await db(`leituras_transito?lido_em=lt.${new Date(Date.now() - 90 * 864e5).toISOString()}`, { method: 'DELETE', prefer: 'return=minimal' }).catch(() => {});
      }
    } catch (e) { gravacao.erro = gravacao.erro || String(e.message || e); }
  } else gravacao.erro = 'Supabase não configurado (SUPABASE_URL/SUPABASE_SECRET_KEY)';
  log({ ms, falhas: estado.falhas, gravacao });
  return { estado, gravacao };
}
