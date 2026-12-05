// Traçado dos trechos do MODO DEMO pelas vias reais (rota do OSRM sobre o OpenStreetMap, ODbL).
// Sem isso o demo desenhava retas cortando a baía. Os dados reais continuam vindo da TomTom pelo coletor.
// Uso: node scripts/trechos-demo.mjs  → src/dados/trechos-demo-linhas.json
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TRECHOS_DEMO } from '../src/dados/trechos-demo.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const OSRM = 'https://router.project-osrm.org/route/v1/driving';
const r5 = (v) => Math.round(v * 1e5) / 1e5;

// Douglas-Peucker simples em graus (tolerância ~8 m)
function simplificar(p, tol = 0.00008) {
  if (p.length < 3) return p;
  let maior = 0, idx = 0;
  const [a, b] = [p[0], p.at(-1)];
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs((b[1] - a[1]) * p[i][0] - (b[0] - a[0]) * p[i][1] + b[0] * a[1] - b[1] * a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
    if (d > maior) { maior = d; idx = i; }
  }
  return maior > tol ? [...simplificar(p.slice(0, idx + 1), tol).slice(0, -1), ...simplificar(p.slice(idx), tol)] : [a, b];
}

const saida = {};
for (const t of TRECHOS_DEMO) {
  const url = `${OSRM}/${t.a[1]},${t.a[0]};${t.b[1]},${t.b[0]}?overview=full&geometries=geojson`;
  const r = await fetch(url, { headers: { 'User-Agent': 'sc-explorer-build/1.0' } });
  if (!r.ok) throw new Error(`${t.id}: OSRM ${r.status}`);
  const j = await r.json();
  const linha = simplificar(j.routes[0].geometry.coordinates).map(([lo, la]) => [r5(la), r5(lo)]); // [lat, lon] como o coletor
  saida[t.id] = linha;
  console.log(`${t.id.padEnd(11)} ${(j.routes[0].distance / 1000).toFixed(1)} km  ${linha.length} pontos`);
  await new Promise((ok) => setTimeout(ok, 1100)); // política de uso do servidor público: 1 pedido/s
}
writeFileSync(join(RAIZ, 'src', 'dados', 'trechos-demo-linhas.json'), JSON.stringify(saida));
