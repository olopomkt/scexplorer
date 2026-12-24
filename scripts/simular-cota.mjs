// Simula 31 dias do coletor (uma rodada a cada 12 min, como o pg_cron) e soma as chamadas da TomTom por API, usando o
// MESMO planoDaRodada e as MESMAS cadeias de vias do coletor (cadeiasDaVez: de manhã e à tarde). Mede também a idade de
// CADA via no pico: o app descarta via com mais de 120 min (src/motor/vias.js VELHO_MIN).
// Refazer a conta sempre que mudar as vias. Uso: node scripts/simular-cota.mjs   (não chama API nenhuma)
// Cota grátis mensal (docs.tomtom.com/pricing, conferido em 05/12/2026): Routing 20 mil, Flow 20 mil, Incidents 2,5 mil.
import { planoDaRodada, cadeiasDaVez, CORREDORES, TRECHOS, GRUPOS_ROTAS } from '../api/_lib/coletor.mjs';

const RELEITURA = Number(process.env.RELEITURA ?? 0.02); // fração de vias relidas por desvio de distância (calibração de 16/12: 0 de 95 nos dois sentidos; o estado grava corredores.relidas para conferir)
const VELHO_MIN = 120, VELHO_RARO_MIN = 200;
const CAD = {}, CICLO = {};
for (const volta of [false, true]) for (const m of [0, 1]) {
  CAD[`${volta}-${m}`] = cadeiasDaVez(m, { volta });
  for (const ciclo of [0, 1]) CICLO[`${volta}-${m}-${ciclo}`] = cadeiasDaVez(m, { volta, ciclo });
}
const nCad = (volta) => CAD[`${volta}-0`].length + CAD[`${volta}-1`].length;
let anterior = null, metade = 1, ciclo = 1;
const soma = { routingRotas: 0, routingCorredores: 0, flow: 0, incidentes: 0, rodadasCorredores: 0 };
const lido = new Map(); // id → último lido_em (ms)
let maiorRara = 0;
let maiorIdadePico = 0, viaMaisVelha = '';
const acimaDoLimite = new Set();
const inicio = Date.parse('2026-12-01T03:00:00Z'); // 00h em Brasília
for (let t = inicio; t < inicio + 31 * 864e5; t += 12 * 6e4) {
  const agora = new Date(t);
  const p = planoDaRodada(anterior, agora);
  const iso = agora.toISOString();
  const prox = { ...(anterior || {}) };
  if (p.transito) { soma.flow += TRECHOS.length; soma.incidentes += 1; prox.transito = { lido_em: iso }; }
  if (p.rotas) { soma.routingRotas += GRUPOS_ROTAS.length; prox.rotas = { lido_em: iso }; }
  if (p.corredores) {
    metade = (metade + 1) % 2;
    if (metade === 0) ciclo = (ciclo + 1) % 2;
    const cads = CICLO[`${p.hora >= 15}-${metade}-${ciclo}`];
    soma.routingCorredores += cads.length + Math.round(cads.flat().length * RELEITURA);
    soma.rodadasCorredores += 1;
    for (const c of cads.flat()) lido.set(c.id, t);
    prox.corredores = { lido_em: iso, metade };
  }
  // idade de cada via no pico (9h–19h), depois do 1º dia (o começo da simulação não tem leitura anterior)
  if (p.hora >= 9 && p.hora < 19 && t > inicio + 864e5) {
    for (const c of CORREDORES) {
      const idade = lido.has(c.id) ? (t - lido.get(c.id)) / 6e4 : Infinity;
      if (c.raro && p.hora < 10) continue; // o 1º ciclo completo das ruas raras do dia fecha perto das 10 h
      if (c.raro) maiorRara = Math.max(maiorRara, idade);
      if (!c.raro && idade > maiorIdadePico) { maiorIdadePico = idade; viaMaisVelha = c.id; }
      if (idade > (c.raro ? VELHO_RARO_MIN : VELHO_MIN)) acimaDoLimite.add(c.id);
    }
  }
  if (p.cambio) prox.cambio = { lido_em: iso };
  anterior = prox;
}
const routing = soma.routingRotas + soma.routingCorredores;
const manha = [...CAD['false-0'], ...CAD['false-1']];
console.log(`vias: ${CORREDORES.length} em ${nCad(false)} cadeias de manhã e ${nCad(true)} à tarde (manhã: ${manha.filter((c) => c.length === 1).length} sozinhas; maior cadeia ${Math.max(...manha.map((c) => c.length))} vias)`);
console.log(`Routing/31 dias: ${routing} de 20000 (rotas ${soma.routingRotas} + vias ${soma.routingCorredores}, ${soma.rodadasCorredores} rodadas, releitura ${RELEITURA * 100}%)`);
console.log(`Flow/31 dias: ${soma.flow} de 20000 · Incidents: ${soma.incidentes} de 2500`);
console.log(`via mais velha no pico (9h–19h): ${Math.round(maiorIdadePico)} min (${viaMaisVelha}); acima de ${VELHO_MIN} min: ${acimaDoLimite.size ? [...acimaDoLimite].join(', ') : 'nenhuma'}`);
console.log(`ruas de bairro em ciclo alternado: até ${Math.round(maiorRara)} min entre leituras (10h–19h; o app aceita ${VELHO_RARO_MIN})`);
if (routing > 19000) { console.error('ACIMA da margem de 19 mil de Routing'); process.exitCode = 1; }
if (acimaDoLimite.size) { console.error(`${acimaDoLimite.size} via(s) passam de ${VELHO_MIN} min no pico e somem do app`); process.exitCode = 1; }
