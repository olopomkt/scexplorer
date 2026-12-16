// Lê cada cadeia de vias UMA vez na TomTom (gasta 1 chamada de Routing por cadeia, ~35) e mostra, via por via, a
// distância encadeada × a de referência `m` (leitura avulsa). Via que foge da referência faz retorno na ligação: marque
// `solo: true` em api/_lib/corredores.mjs e rode de novo. Não grava nada no Supabase.
// Uso: node --env-file=.env scripts/calibrar-cadeias.mjs [--volta]   (--volta = sentido da tarde, depois das 15 h)
import { cadeiasDaVez, viasDaRota, distanciaConfere } from '../api/_lib/coletor.mjs';

const K = process.env.TOMTOM_KEY;
if (!K) { console.error('TOMTOM_KEY ausente (rode com --env-file=.env)'); process.exit(1); }
const volta = process.argv.includes('--volta');
const fmt = (p) => `${p[0]},${p[1]}`;
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const cadeias = [...cadeiasDaVez(0, { volta }), ...cadeiasDaVez(1, { volta })].filter((c) => c.length > 1);
const fora = [];
let chamadas = 0;
for (const [i, cad] of cadeias.entries()) {
  const pts = cad.flatMap((c) => (c.idaVolta && volta ? [c.b, c.meio, c.a] : [c.a, c.meio, c.b]).filter(Boolean)).map(fmt).join(':');
  let j;
  for (let t = 0; t < 3; t++) {
    chamadas++;
    const r = await fetch(`https://api.tomtom.com/routing/1/calculateRoute/${pts}/json?key=${K}&traffic=true&computeTravelTimeFor=all&routeType=fastest&sectionType=traffic`);
    if (r.status === 429) { await pausa(2000); continue; }
    j = await r.json(); break;
  }
  if (!j?.routes) { console.log(`cadeia ${i}: sem resposta`); continue; }
  const vias = viasDaRota(cad, j.routes[0], { volta, agora: new Date() });
  const tempo = Math.round(j.routes[0].summary.travelTimeInSeconds / 60);
  console.log(`cadeia ${i} (${cad.length} vias, rota inteira ${tempo} min):`);
  for (const [k, v] of vias.entries()) {
    const c = cad[k], metros = Math.round(v.km * 1000);
    const ok = distanciaConfere(c, metros, c.idaVolta && volta);
    if (!ok) fora.push(c.id);
    console.log(`  ${ok ? 'ok  ' : 'FORA'} ${c.id.padEnd(22)} ${String(metros).padStart(6)} m × ref ${String(c.idaVolta && volta ? c.mv ?? c.m : c.m).padStart(6)} m · ${v.min} min (livre ${v.livre_min})`);
  }
  await pausa(700);
}
console.log(`\n${chamadas} chamadas · ${volta ? 'sentido da tarde' : 'sentido da manhã'} · fora da referência: ${fora.length ? fora.join(', ') : 'nenhuma'}`);
