// Gera public/geo/praias.json: o contorno real da areia de cada praia (OpenStreetMap, natural=beach)
// e os pontos que alimentam o mapa de calor (amostrados DENTRO da areia, espaçamento fixo, para que a
// intensidade dependa da lotação e não do tamanho da praia).
//
// Uso: node scripts/praias-geo.mjs [cache-overpass.json]
// Sem cache, consulta a Overpass API (grátis). Rodar de novo quando entrar praia nova em lugares.js
// ou quando o OSM ganhar o contorno de uma praia que hoje vem da linha da costa.
// Depois de gerar, suba a VERSAO do public/sw.js (o arquivo fica em cache no aparelho).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRAIAS } from '../src/conteudo/lugares.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const OVERPASS = 'https://overpass-api.de/api/interpreter';
const BBOX = '-28.00,-48.70,-27.08,-48.35'; // 24/12: Palhoça (Guarda do Embaú) até Porto Belo e Bombinhas

// Praia → elemento do OSM (conferido pelo nome em 05/12/2026). null = não existe contorno no OSM:
// usa a linha da costa, `meio` metros para cada lado do ponto da praia.
const OSM = {
  jurere: 'r3418711', canasvieiras: 'r6436280', ingleses: 'r6435396', santinho: 'r6448201', brava: 'r6436272',
  daniela: 'r6464169', mocambique: 'r4278016', barra: 'r4199191', joaquina: 'r6455059', campeche: 'r6455060',
  morrodaspedras: 'r6872878', armacao: 'r6442370', matadeiro: 'r6442371', lagoinhadoleste: 'r6442368',
  pantano: 'r6464167', ribeirao: 'r6690006',
  mole: { costa: [-27.6030, -48.4330], meio: 480 },
  santoantonio: { costa: [-27.5070, -48.5205], meio: 330 },
  // 16/12/2026: o contorno "Jurerê" (r3418711) é a praia inteira e já é de 'jurere'; o trecho Tradicional sai da costa
  juretradicional: { costa: [-27.4378, -48.4880], meio: 700 },
};

async function overpass(q) {
  // servidor principal e um espelho; a Overpass às vezes devolve 502/504 em horário de pico
  let erro;
  for (const url of [OVERPASS, 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', OVERPASS]) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'User-Agent': 'sc-explorer-build/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: `data=${encodeURIComponent(q)}` });
      const txt = await r.text();
      // espelho lotado às vezes responde 200 com uma página XML de erro: só vale se for JSON
      if (r.ok) { try { return JSON.parse(txt); } catch { /* tenta o próximo */ } }
      erro = new Error(`Overpass ${r.status} em ${url}: ${txt.replace(/\s+/g, ' ').slice(0, 120)}`);
    } catch (e) { erro = e; }
    await new Promise((ok) => setTimeout(ok, 4000));
  }
  throw erro;
}

// ---------- geometria (metros locais em torno de Florianópolis) ----------
const LAT0 = -27.6, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KY = 110574;
const m = ([lon, lat]) => [lon * KX, lat * KY];
const g = ([x, y]) => [x / KX, y / KY];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const r5 = (v) => Math.round(v * 1e5) / 1e5;
const arred = (p) => [r5(p[0]), r5(p[1])];

function costurar(trechos) {
  // junta os caminhos "outer" de uma relação em anéis fechados
  const soltos = trechos.map((t) => t.slice());
  const aneis = [];
  while (soltos.length) {
    let anel = soltos.shift();
    let mudou = true;
    while (mudou && dist(m(anel[0]), m(anel.at(-1))) > 0.5) {
      mudou = false;
      for (let i = 0; i < soltos.length; i++) {
        const s = soltos[i], fim = anel.at(-1);
        if (dist(m(s[0]), m(fim)) < 0.5) anel = anel.concat(s.slice(1));
        else if (dist(m(s.at(-1)), m(fim)) < 0.5) anel = anel.concat(s.slice(0, -1).reverse());
        else continue;
        soltos.splice(i, 1); mudou = true; break;
      }
    }
    if (anel.length >= 4) aneis.push(anel);
  }
  return aneis;
}

function simplificar(pts, tol) {
  // Douglas-Peucker em metros. Anel fechado: corta no ponto mais longe do início (senão a reta base tem tamanho 0).
  if (pts.length < 3) return pts;
  if (dist(m(pts[0]), m(pts.at(-1))) < 0.5) {
    let k = 1;
    pts.forEach((p, i) => { if (dist(m(p), m(pts[0])) > dist(m(pts[k]), m(pts[0]))) k = i; });
    return [...simplificar(pts.slice(0, k + 1), tol).slice(0, -1), ...simplificar(pts.slice(k), tol)];
  }
  const P = pts.map(m);
  const manter = new Uint8Array(P.length); manter[0] = manter[P.length - 1] = 1;
  const pilha = [[0, P.length - 1]];
  while (pilha.length) {
    const [a, b] = pilha.pop();
    let maior = 0, idx = -1;
    const [x1, y1] = P[a], [x2, y2] = P[b], L = Math.hypot(x2 - x1, y2 - y1) || 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((y2 - y1) * P[i][0] - (x2 - x1) * P[i][1] + x2 * y1 - y2 * x1) / L;
      if (d > maior) { maior = d; idx = i; }
    }
    if (maior > tol) { manter[idx] = 1; pilha.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => manter[i]);
}

function dentro([x, y], anel) {
  let d = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i], [xj, yj] = anel[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}

function amostrar(aneis, passo = 42, teto = 140) {
  // grade regular dentro da areia; faixa fina demais → pontos ao longo do contorno
  const A = aneis.map((a) => a.map(m));
  const xs = A.flat().map((p) => p[0]), ys = A.flat().map((p) => p[1]);
  let out = [], usado = passo;
  for (let p = passo; ; p *= 1.25) {
    usado = p;
    out = [];
    for (let x = Math.min(...xs) + p / 2; x < Math.max(...xs); x += p)
      for (let y = Math.min(...ys) + p / 2; y < Math.max(...ys); y += p)
        if (A.some((a) => dentro([x, y], a))) out.push([x, y]);
    if (out.length <= teto) break;
  }
  if (out.length < 6) { out = A.flatMap((a) => reamostrar(a, passo)); usado = passo; }
  // peso: compensa a grade mais aberta das praias longas (densidade ∝ 1/passo²)
  return { pts: out.map(g).map(arred), peso: Math.round((usado / passo) ** 2 * 100) / 100 };
}

function reamostrar(linha, passo) {
  const out = [linha[0]];
  let sobra = 0;
  for (let i = 1; i < linha.length; i++) {
    const a = linha[i - 1], b = linha[i], L = dist(a, b);
    let t = passo - sobra;
    while (t <= L) { out.push([a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L]); t += passo; }
    sobra = (sobra + L) % passo;
  }
  return out;
}

function faixaDaCosta(costas, [lat, lon], meio) {
  // acha o vértice de costa mais próximo e anda `meio` metros para cada lado; vira uma faixa de 30 m
  const alvo = m([lon, lat]);
  let melhor = null;
  for (const w of costas) {
    const L = reamostrar(w.geometry.map((p) => m([p.lon, p.lat])), 8);
    L.forEach((p, i) => { const d = dist(p, alvo); if (!melhor || d < melhor.d) melhor = { d, L, i }; });
  }
  const passos = Math.round(meio / 8);
  const linha = melhor.L.slice(Math.max(0, melhor.i - passos), melhor.i + passos + 1);
  // deslocamento para os dois lados da linha (a costa do OSM tem terra à esquerda)
  const lado = (s) => linha.map((p, i) => {
    const a = linha[Math.max(0, i - 1)], b = linha[Math.min(linha.length - 1, i + 1)];
    const L = dist(a, b) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    return [p[0] + nx * s, p[1] + ny * s];
  });
  const anel = [...lado(28), ...lado(-2).reverse()];
  anel.push(anel[0]);
  return { aneis: [anel.map(g)], distancia: Math.round(melhor.d) };
}

// ---------- principal ----------
const cache = process.argv[2];
const praias = cache ? JSON.parse(readFileSync(cache, 'utf8')) : await overpass(`[out:json][timeout:90];(way["natural"="beach"](${BBOX});relation["natural"="beach"](${BBOX}););out geom;`);
const porId = new Map(praias.elements.map((e) => [e.type[0] + e.id, e]));
const pedidosCosta = Object.values(OSM).filter((v) => v?.costa);
const costas = pedidosCosta.length
  ? (await overpass(`[out:json][timeout:60];(${pedidosCosta.map((v) => `way["natural"="coastline"](around:1500,${v.costa[0]},${v.costa[1]});`).join('')});out geom;`)).elements
  : [];

// Orientação de cada praia (para onde o mar está, azimute 0 = norte): média das normais da linha da costa
// num raio de 400 m da praia. Na linha da costa do OSM a água fica à DIREITA do sentido do traço.
const costaToda = (await overpass(`[out:json][timeout:90];way["natural"="coastline"](${BBOX});out geom;`)).elements
  .map((w) => w.geometry.map((q) => m([q.lon, q.lat])));
function orientacao(centro) {
  const c = m(centro); let sx = 0, sy = 0, perto = Infinity;
  for (const l of costaToda) for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]];
    const t = Math.max(0, Math.min(1, ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1)));
    const d = dist(c, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    perto = Math.min(perto, d);
    if (d > 400) continue;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    sx += dy; sy += -dx; // normal à direita (lado da água), ponderada pelo comprimento do segmento
  }
  if (!sx && !sy) return { face: null, perto: Math.round(perto) };
  return { face: Math.round(((Math.atan2(sx, sy) * 180) / Math.PI + 360) % 360), perto: Math.round(perto) };
}

const saida = {}, faces = {};
for (const p of PRAIAS) {
  const ref = OSM[p.id] ?? p.osm ?? null;
  if (!ref) { console.log(`${p.id.padEnd(16)} SEM contorno no OSM: fica fora do calor`); continue; }
  let aneis, origem;
  if (typeof ref === 'string') {
    const e = porId.get(ref);
    if (!e) throw new Error(`${p.id}: ${ref} não veio do OSM`);
    const trechos = e.type === 'way' ? [e.geometry] : e.members.filter((x) => x.role !== 'inner' && x.geometry).map((x) => x.geometry);
    aneis = costurar(trechos.map((t) => t.map((q) => [q.lon, q.lat])));
    origem = `osm:${ref}`;
  } else if (ref?.costa) {
    const f = faixaDaCosta(costas, ref.costa, ref.meio);
    aneis = f.aneis; origem = `costa (${f.distancia} m do ponto)`;
  } else throw new Error(`${p.id}: sem referência no mapa OSM`);
  aneis = aneis.map((a) => simplificar(a, 2.5).map(arred));
  const todos = aneis.flat();
  const bbox = [Math.min(...todos.map((q) => q[0])), Math.min(...todos.map((q) => q[1])), Math.max(...todos.map((q) => q[0])), Math.max(...todos.map((q) => q[1]))].map(r5);
  const { pts, peso } = amostrar(aneis);
  // ponto do rótulo: o ponto de calor mais perto do centro da praia (cai sempre na areia)
  const cx = (bbox[0] + bbox[2]) / 2, cy = (bbox[1] + bbox[3]) / 2;
  const c = pts.reduce((a, b) => (dist(m(b), m([cx, cy])) < dist(m(a), m([cx, cy])) ? b : a), pts[0]);
  saida[p.id] = { c, bbox, aneis, pts, peso, origem };
  const o = orientacao(c);
  if (o.face != null) faces[p.id] = o.face;
  console.log(`${p.id.padEnd(16)} ${origem.padEnd(24)} anel ${String(todos.length).padStart(4)} pts calor ${pts.length} peso ${peso} · mar a ${o.face ?? '?'}° (costa a ${o.perto} m)`);
}
// orientação vai para o pacote principal (o decisor e o "abrigado do vento" usam sem baixar o mapa)
writeFileSync(join(RAIZ, 'src', 'conteudo', 'praias-face.js'), `// GERADO por scripts/praias-geo.mjs. Não editar à mão.
// Orientação de cada praia: azimute do mar visto da areia (0 = norte, 90 = leste, 180 = sul, 270 = oeste).
// Módulo JS (e não .json) para o motor de roteiro e o decisor rodarem também no Node, nos testes.
export default ${JSON.stringify(faces)};
`);

const arq = join(RAIZ, 'public', 'geo', 'praias.json');
mkdirSync(dirname(arq), { recursive: true });
writeFileSync(arq, JSON.stringify({ fonte: '© OpenStreetMap (ODbL)', gerado: new Date().toISOString().slice(0, 10), praias: saida }));
console.log(`→ ${arq} (${(JSON.stringify(saida).length / 1024).toFixed(1)} KB)`);
