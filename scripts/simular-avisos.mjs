// Simula um dia de avisos no celular sobre um estado salvo (JSON), sem banco e sem enviar nada.
// Uso: node scripts/simular-avisos.mjs <estado.json> [idioma]   (mostra o que cada perfil receberia, rodada a rodada)
import fs from 'node:fs';
const base = JSON.parse(fs.readFileSync(process.argv[2])), lingua = process.argv[3] || 'pt';
const Real = Date, dia = new Real(Real.parse(base.atualizado) - 3 * 36e5).toISOString().slice(0, 10);
let agoraMs = 0;
globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [agoraMs])); } static now() { return agoraMs; } };
const { avisosDaRodada, avisosPessoais, escolher, corpoNotificacao } = await import('../api/_lib/push.mjs');
const PERFIS = { 'sem perfil': {}, 'Norte da Ilha': { base: 'norte', favs: ['joaquina'] }, 'Sul, sem carro': { base: 'sul', carro: false }, Bombinhas: { base: 'bombinhas' } };
// as filas do estado salvo aparecem das 10h às 12h e das 16h em diante; fora disso, trânsito normal
const rodada = (h) => {
  const e = structuredClone(base), iso = new Real(agoraMs).toISOString(), cheio = (h >= 10 && h < 12) || h >= 16;
  e.atualizado = iso; e.transito.lido_em = iso; if (!cheio) e.transito.incidentes = [];
  for (const v of e.corredores.vias) { v.lido_em = iso; if (!cheio) v.min = v.usual_min ?? v.livre_min; }
  return e;
};
for (const [nome, avisos] of Object.entries(PERFIS)) {
  const s = { avisos, enviados: {}, envios_dia: 0, envios_data: dia };
  console.log(`\n━━ ${nome}`);
  for (let m = 6 * 60; m < 23 * 60; m += 12) {
    agoraMs = Real.parse(`${dia}T00:00:00-03:00`) + m * 6e4;
    const agora = new Date(), e = rodada(Math.floor(m / 60));
    const l = escolher([...avisosDaRodada(e, agora), ...avisosPessoais(e, agora, avisos)], s, agora);
    if (!l.length) continue;
    const c = corpoNotificacao(l, lingua), hm = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    for (const a of l) for (const k of a.chaves || [a.chave]) s.enviados[k] = agora.toISOString();
    if (l.some((a) => !a.grave)) { s.enviados._u = agora.toISOString(); s.envios_dia++; }
    console.log(`${hm} [${s.envios_dia}] ${c.titulo}\n      ${c.texto.replace(/\n/g, '\n      ')}   → ${c.url}`);
  }
}
