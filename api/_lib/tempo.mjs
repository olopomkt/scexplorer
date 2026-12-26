// O tempo AGORA em cada zona, cruzando medição e modelo (26/12/2026). Antes valia uma fonte só (WeatherAPI, que estima) e
// um ponto só (Centro de Florianópolis): o app dizia "lluvia" em Bombinhas com sol, e o contrário.
//   MEDIÇÃO  · pluviômetros do Cemaden (chuva dos últimos minutos, sem chave) e METAR do aeroporto (SBFL, observação de hora em hora)
//   MODELO   · WeatherAPI e OpenWeather (as duas estimam para o ponto; quando discordam, uma sozinha não basta para dizer chuva)
// Regra: pluviômetro a até 8 km marcando chuva agora = chove. Fora isso, soma de pesos (decidirTempo). Sem DOM nem rede nas
// funções puras: testadas em scripts/testar-tempo.mjs.

// Estações do Cemaden que estavam transmitindo em 26/12/2026 (coordenadas: mapservices.cemaden.gov.br). As de Gov. Celso
// Ramos, Tijucas, Porto Belo e do norte da Ilha (Canasvieiras) estão paradas; se voltarem, é só incluir aqui.
export const PLUVIOMETROS = {
  6291: ['Areias do Campeche', -27.706, -48.5], 6296: ['Rio Vermelho', -27.491, -48.418], 6292: ['Armação (SC-406)', -27.754, -48.51],
  6275: ['Areias, São José', -27.559, -48.631], 6279: ['Serraria, São José', -27.546, -48.643],
  8500: ['Praia de Fora, Palhoça', -27.73015, -48.6398], 8502: ['Pinheira, Palhoça', -27.887418, -48.585601], 8501: ['Aririú, Palhoça', -27.67986, -48.69472],
  8480: ['Bombas, Bombinhas', -27.14472, -48.51068], 3991: ['Ilhota, Itapema', -27.06, -48.602], 3990: ['Alto São Bento, Itapema', -27.085, -48.618],
};
const AEROPORTO = [-27.6703, -48.5525]; // SBFL
export const distKm = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 98.6);
const r1 = (n) => Math.round(n * 10) / 10;

// "26/12/26 22:10" (UTC) → ms
const dataCemaden = (s) => { const m = /(\d+)\/(\d+)\/(\d+) (\d+):(\d+)/.exec(s || ''); return m ? Date.UTC(2000 + +m[3], m[2] - 1, +m[1], +m[4], +m[5]) : null; };
// Lista do Cemaden → leituras úteis. Com chuva a estação transmite a cada 10 min; sem chuva, de hora em hora.
// Por isso "0" vale até 75 min e "choveu" só até 25 min. Relógio adiantado (até 60 min) conta como agora.
export function lerPluviometros(lista, agora) {
  const out = [];
  for (const x of lista || []) {
    const est = PLUVIOMETROS[x.idestacao], t = dataCemaden(x.datahoraUltimovalor), mm = Number(x.ultimovalor);
    if (!est || t == null || x.ultimovalor == null || x.ultimovalor === '' || !Number.isFinite(mm)) continue;
    const idade = Math.round((agora - t) / 6e4);
    if (idade < -60 || idade > (mm > 0 ? 25 : 75)) continue;
    out.push({ nome: est[0], ponto: [est[1], est[2]], mm, min: idade < -5 ? null : Math.max(0, idade) }); // relógio adiantado: não dá para dizer há quantos minutos
  }
  return out;
}

// METAR → o que o observador ou sensor vê NO aeroporto. VC (vizinhança) e RE (recente) não contam como chuva no lugar.
export function lerMetar(raw, obsMs, agora) {
  const min = Math.round((agora - obsMs) / 6e4);
  if (!raw || !(min >= -10 && min <= 75)) return null;
  const corpo = raw.replace(/\s(TREND|TEMPO|BECMG|NOSIG|RMK)\b.*$/, '').split(/\s+/).slice(3);
  const fen = corpo.filter((x) => /^(\+|-|VC|RE)?(MI|BC|PR|DR|BL|SH|TS|FZ)?(TS|SH|DZ|RA|SN|GR|GS|BR|FG|HZ|FU)*$/.test(x) && x);
  const noLugar = fen.filter((x) => !/^(VC|RE)/.test(x));
  const chuva = noLugar.some((x) => /RA|DZ/.test(x));
  const cob = { FEW: 20, SCT: 40, BKN: 75, OVC: 100 };
  const camadas = corpo.map((x) => /^(FEW|SCT|BKN|OVC)(\d{3})/.exec(x)).filter(Boolean);
  const nuvens = /\b(CAVOK|SKC|NSC|CLR|NCD)\b/.test(raw) ? 5 : camadas.length ? Math.max(...camadas.map((m) => cob[m[1]] * (+m[2] >= 200 ? 0.5 : 1))) : null; // nuvem alta e fina deixa passar o sol
  return { chuva, forte: noLugar.some((x) => /^\+/.test(x)), trovoada: fen.some((x) => /TS/.test(x) && !/^RE/.test(x)), neblina: noLugar.some((x) => /FG/.test(x)), nuvens, min: Math.max(0, min) };
}

const PESO_KM = [[5, 3], [10, 2], [16, 1]];
const pesoDist = (km) => PESO_KM.find(([d]) => km <= d)?.[1] || 0;
const TROVAO_WA = new Set([1087, 1273, 1276, 1279, 1282]);
// 1063 e 1072 ("patchy … nearby") ficam fora: é chuva por perto, não no lugar; valem só se vier milímetro
const CHUVA_WA = new Set([1150, 1153, 1168, 1171, 1180, 1183, 1186, 1189, 1192, 1195, 1198, 1201, 1240, 1243, 1246, 1273, 1276]);

// ponto [lat, lon]; wa = { code, mm, nuvens }; ow = { id, mm1h, nuvens } ou null; pluvs = lerPluviometros(); metar = lerMetar() ou null
// → { chovendo, cond, nuvens, mm_h, trovoada_perto, certeza: 'medida'|'estimada'|'incerta', medidor: { nome, min, km } | null }
export function decidirTempo({ ponto, wa, ow, pluvs = [], metar = null }) {
  const perto = pluvs.map((p) => ({ ...p, km: distKm(ponto, p.ponto) })).filter((p) => p.km <= 16).sort((a, b) => a.km - b.km);
  const molhado = perto.find((p) => p.mm > 0), seco = perto.find((p) => !(p.mm > 0));
  const kmAero = distKm(ponto, AEROPORTO), pMetar = metar && kmAero <= 10 ? 2 : metar && kmAero <= 16 ? 1 : 0;
  const waChove = !!wa && (wa.mm > 0.1 || CHUVA_WA.has(+wa.code)), owChove = !!ow && (ow.mm1h > 0 || (+ow.id < 600 && !(+ow.id >= 210 && +ow.id <= 221)));
  let s = 0;
  if (molhado) s += pesoDist(molhado.km);
  if (seco) s -= pesoDist(seco.km);
  if (pMetar) s += metar.chuva ? pMetar : -pMetar;
  if (ow) s += owChove ? 1.5 : -1.5;
  // sozinha (OpenWeather fora do ar e sem medidor), a WeatherAPI só vale para chuva de verdade: o chuvisco dela erra muito
  if (wa) s += waChove ? (ow || wa.mm >= 1 ? 1 : 0.5) : -1;
  // os dois modelos dizem chuva e o medidor seco não é do lado (> 5 km): pancada de verão cabe nessa distância
  const certo = molhado && molhado.km <= 8 && !(seco && seco.km < molhado.km - 3);
  const chovendo = !!certo || s >= 1;

  const medidores = perto.filter((p) => p.km <= 10 && (p.mm > 0) === chovendo);
  const medeAero = pMetar === 2 && metar.chuva === chovendo;
  const certeza = medidores.length || medeAero ? 'medida' : (!ow || !wa || waChove === owChove) ? (ow && wa ? 'estimada' : 'incerta') : 'incerta';
  const medidor = medidores.length ? { nome: medidores[0].nome, min: medidores[0].min, km: Math.round(medidores[0].km) } : medeAero ? { nome: 'aeroporto', min: metar.min, km: Math.round(kmAero) } : null;

  // nuvens: média pesada; o modelo que errou a chuva pesa pouco (é o mesmo erro que pinta o céu de cinza)
  const v = [];
  if (wa?.nuvens != null) v.push([wa.nuvens, waChove === chovendo ? 1 : 0.3]);
  if (ow?.nuvens != null) v.push([ow.nuvens, owChove === chovendo ? 1 : 0.3]);
  if (pMetar && metar.nuvens != null) v.push([metar.nuvens, pMetar]);
  const nuvens = v.length ? Math.round(v.reduce((a, [n, p]) => a + n * p, 0) / v.reduce((a, [, p]) => a + p, 0)) : null;

  const trovaoOw = !!ow && +ow.id >= 200 && +ow.id < 300, trovaoWa = !!wa && TROVAO_WA.has(+wa.code), trovaoAero = !!metar?.trovoada && kmAero <= 20;
  const trovoada = trovaoAero || trovaoOw || (trovaoWa && (chovendo || !ow));
  let cond, mm_h = 0;
  if (chovendo) {
    mm_h = r1(Math.max(molhado && molhado.km <= 10 ? molhado.mm * 6 : 0, owChove ? ow.mm1h || 0 : 0, !molhado && waChove ? wa.mm || 0 : 0));
    cond = trovoada ? 'tormenta' : mm_h >= 1 || (pMetar === 2 && metar.chuva && metar.forte) ? 'chuva' : 'chuvisco';
  } else if ((pMetar === 2 && metar.neblina) || (ow && +ow.id === 741 && wa && [1135, 1147].includes(+wa.code))) cond = 'neblina';
  else cond = nuvens == null ? 'nublado' : nuvens <= 20 ? 'despejado' : nuvens <= 65 ? 'parcial' : 'nublado';
  return { chovendo, cond, nuvens, mm_h, trovoada_perto: trovoada && cond !== 'tormenta', certeza, medidor };
}
export const iconeDe = (cond, dia) => ({ despejado: dia ? 'sol' : 'lua', parcial: dia ? 'sol-nuvem' : 'lua-nuvem', chuvisco: 'chuva', chuva: 'chuva', tormenta: 'tormenta' })[cond] || 'nuvem';

// Chance de chuva da hora: média entre a WeatherAPI (por hora) e a OpenWeather (blocos de 3 h). `blocos` = [{ ini, pop }] em ms e %.
export function misturarProb(prob, ms, blocos) {
  const b = (blocos || []).find((x) => ms >= x.ini && ms < x.ini + 3 * 36e5);
  return b ? Math.round((prob + b.pop) / 2) : prob;
}

// ---- rede (cada fonte falha sozinha; sem ela, decidirTempo usa as outras) ----
// O Cemaden às vezes não responde (e parece barrar rajada: uma tentativa só por rodada). Se cair, valem as últimas leituras (`antes`), que ainda passam pelo prazo de
// validade de lerPluviometros. `cemaden` volta para o estado só com as nossas estações.
export async function lerMedicoes(json, agora, falhas = {}, antes = []) {
  const ms = agora.getTime();
  const url = 'https://resources.cemaden.gov.br/graficos/interativo/getJson2.php?uf=SC';
  const [cem, met] = await Promise.allSettled([
    json(url, 8000),
    json('https://aviationweather.gov/api/data/metar?ids=SBFL&format=json&hours=2', 9000),
  ]);
  if (cem.status === 'rejected') falhas.cemaden = String(cem.reason?.message || cem.reason).slice(0, 120);
  if (met.status === 'rejected') falhas.metar = String(met.reason?.message || met.reason).slice(0, 120);
  const m = met.status === 'fulfilled' && Array.isArray(met.value) ? [...met.value].sort((a, b) => b.obsTime - a.obsTime)[0] : null;
  const cemaden = cem.status === 'fulfilled' && Array.isArray(cem.value)
    ? cem.value.filter((x) => PLUVIOMETROS[x.idestacao]).map(({ idestacao, ultimovalor, datahoraUltimovalor }) => ({ idestacao, ultimovalor, datahoraUltimovalor })) : antes || [];
  return { cemaden, pluvs: lerPluviometros(cemaden, ms), metar: m ? lerMetar(m.rawOb, m.obsTime * 1000, ms) : null };
}
export async function lerOpenWeather(json, chave, [lat, lon]) {
  if (!chave) return { agora: null, blocos: [] };
  const q = `lat=${lat}&lon=${lon}&units=metric&appid=${chave.trim()}`;
  const [a, f] = await Promise.allSettled([json(`https://api.openweathermap.org/data/2.5/weather?${q}`), json(`https://api.openweathermap.org/data/2.5/forecast?${q}&cnt=9`)]);
  return {
    agora: a.status === 'fulfilled' && a.value?.weather?.length ? { id: Math.min(...a.value.weather.map((x) => x.id)), mm1h: a.value.rain?.['1h'] || 0, nuvens: a.value.clouds?.all ?? null } : null,
    blocos: f.status === 'fulfilled' ? (f.value.list || []).map((x) => ({ ini: x.dt * 1000 - 3 * 36e5, pop: Math.round((x.pop || 0) * 100) })) : [], // o bloco TERMINA em dt (rain.3h = "last 3 hours", openweathermap.org/forecast5)
  };
}
