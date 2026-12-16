// Mede a distância de referência `m` de cada via: rota AVULSA SEM trânsito (traffic=false), que segue a própria via em vez
// de contornar um engarrafamento. Gasta 1 chamada de Routing por via. Grava o `m` novo em api/_lib/corredores.mjs.
// Com --volta: mede `mv`, a referência da VOLTA (b → a) das vias idaVolta, e grava logo depois do `m`.
// Uso: node --env-file=.env scripts/medir-referencia.mjs [--volta] [id ...]   (sem ids = todas)
import fs from 'node:fs';
import { CORREDORES } from '../api/_lib/corredores.mjs';

const K = process.env.TOMTOM_KEY;
if (!K) { console.error('TOMTOM_KEY ausente (rode com --env-file=.env)'); process.exit(1); }
const VOLTA = process.argv.includes('--volta');
const so = process.argv.slice(2).filter((x) => x !== '--volta');
const fmt = (p) => `${p[0]},${p[1]}`;
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const ARQ = new URL('../api/_lib/corredores.mjs', import.meta.url);
let fonte = fs.readFileSync(ARQ, 'utf8');
for (const c of CORREDORES.filter((x) => (!so.length || so.includes(x.id)) && (!VOLTA || x.idaVolta))) {
  const pts = (VOLTA ? [c.b, c.meio, c.a] : [c.a, c.meio, c.b]).filter(Boolean).map(fmt).join(':');
  let j;
  for (let t = 0; t < 3 && !j; t++) {
    const r = await fetch(`https://api.tomtom.com/routing/1/calculateRoute/${pts}/json?key=${K}&traffic=false&routeType=fastest`);
    if (r.status === 429) { await pausa(2000); continue; }
    j = await r.json();
  }
  const m = j?.routes?.[0]?.summary?.lengthInMeters;
  if (!m) { console.log(`${c.id}: sem resposta`); continue; }
  const antes = VOLTA ? c.mv ?? c.m : c.m;
  const dif = antes ? Math.round(((m - antes) / antes) * 100) : null;
  console.log(`${c.id.padEnd(22)}${VOLTA ? ' volta' : ''} ${String(antes).padStart(6)} → ${String(m).padStart(6)} m${dif != null && Math.abs(dif) >= 10 ? `  (${dif > 0 ? '+' : ''}${dif}%)` : ''}`);
  if (VOLTA) {
    const re = new RegExp(`(\\{ id: '${c.id}',[^\\n]*?m: \\d+)(?:, mv: \\d+)?( \\})`);
    if (!re.test(fonte)) throw new Error(`linha de ${c.id} não encontrada`);
    fonte = fonte.replace(re, `$1, mv: ${m}$2`);
  } else {
    const re = new RegExp(`(\\{ id: '${c.id}',[^\\n]*?m: )\\d+`);
    if (!re.test(fonte)) throw new Error(`linha de ${c.id} não encontrada`);
    fonte = fonte.replace(re, `$1${m}`);
  }
  await pausa(450);
}
fs.writeFileSync(ARQ, fonte);
