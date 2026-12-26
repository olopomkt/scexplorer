// "¿Adónde voy ahora?": escolhe praias por REGRAS (sem IA) com os dados do momento.
// Pesa lotação estimada, vento × orientação da praia, ondas da região, chuva da zona, perfil, carro e trânsito.
// Também monta o Plano B (praia parecida e mais vazia por perto) e a lista de praias abrigadas do vento.
import { PRAIAS, FORA_DA_ILHA, LITORAL_NORTE } from '../conteudo/lugares.js';
import { distRota as distKm } from './geo.js';
import FACES from '../conteudo/praias-face.js';
import { estimar, curvaDoDia, nivel, zonaClima } from './lotacao.js';
import { partesSP } from '../i18n.js';
import { CENTRO_ZONA } from './perfil.js';
import { temOnibus } from './onibus.js';

export const faceDe = (p) => FACES[p.id] ?? p.face ?? null;
// zona do clima/mar de cada região (as baías do "centro" e do continente ficam a norte ou a sul da ponte)
export const zonaDe = zonaClima;
// zona do MAR: o litoral norte tem um ponto só, em frente a Bombinhas
export const zonaMar = (p) => (LITORAL_NORTE.includes(p.regiao) ? 'bombinhas' : p.regiao === 'centro' || p.regiao === 'continente' ? (p.lat > -27.6 ? 'norte' : 'sul') : p.regiao);
const difAng = (a, b) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return d > 180 ? 360 - d : d; };
const ROTA_REGIAO = { norte: 'jurere', leste: 'lagoa', sul: 'campeche', palhoca: 'guarda', gcr: 'gcr', portobelo: 'portobelo', bombinhas: 'bombinhas' };

export function ventoNa(estado, p) {
  const z = estado?.zonas?.[zonaDe(p)] || estado?.clima || {};
  return { kmh: z.vento_kmh ?? 0, rajada: z.rajada_kmh ?? 0, grau: z.vento_grau ?? null, dir: z.vento_dir || null };
}
// 'abrigada' (vento sopra da terra para o mar), 'frente' (vento do mar para a areia), 'lado' ou null (sem dado)
export function relacaoVento(estado, p) {
  const v = ventoNa(estado, p), f = faceDe(p);
  if (v.grau == null || f == null || v.kmh < 12) return null;
  const d = difAng(v.grau, f);
  return d < 60 ? 'frente' : d > 120 ? 'abrigada' : 'lado';
}

export function ondaNa(estado, p) {
  const r = estado?.mar?.regioes?.[zonaMar(p)] || estado?.mar?.regioes?.leste;
  return r?.onda_m ?? estado?.mar?.onda_m ?? null;
}

// opts: { perfil: 'familia'|'casal'|'sozinho'|'amigos'|null, quer: 'melhor'|'calmo'|'ondas'|'vazio', carro: true|false, h }
export function avaliar(estado, p, opts = {}) {
  const { perfil = null, quer = 'melhor', carro = true } = opts;
  const h = opts.h ?? partesSP().h;
  const v = estimar(estado, p, Math.min(20, Math.max(7, h)));
  const motivos = [], contras = [];
  let s = 50;

  // lotação (estimativa)
  if (quer === 'vazio') s += (60 - v) * 0.8; else s += (60 - v) * 0.35;
  // "o melhor" também considera a fama da praia (estrutura, acesso): senão só ganham as praias minúsculas
  if (quer !== 'vazio') s += (p.pop ?? 0.5) * 34;
  // baías do centro (Santo Antônio, Sambaqui, Ribeirão, Tapera…) valem pelo pôr do sol e pela mesa, não como praia do meio-dia
  if (p.regiao === 'centro' && quer !== 'vazio' && h < 16) s -= 14;
  if (v < 40) motivos.push(['Poca gente ahora (estimación)']); else if (v >= 70) contras.push(['Muy llena a esta hora (estimación)']);

  if (v > 78 && quer !== 'vazio') s -= (v - 78) * 1.2; // no pico, a famosa lotada cede para a parecida mais vazia

  // vento × orientação
  const rv = relacaoVento(estado, p), vt = ventoNa(estado, p);
  if (rv === 'abrigada') { s += Math.min(16, vt.kmh / 2); if (vt.kmh >= 18) motivos.push(['Protegida del viento {dir}', { dir: vt.dir }]); }
  if (rv === 'frente') { s -= Math.min(22, vt.kmh * 0.8); contras.push(['Viento de frente desde el mar ({n} km/h)', { n: vt.kmh }]); }

  // mar
  const o = ondaNa(estado, p);
  const calmo = p.mar === 'baia' || (o != null && o < 0.8) || rv === 'abrigada';
  if (quer === 'ondas') {
    if (p.mar === 'aberto' && o >= 0.8) { s += 18 + Math.min(10, o * 5); motivos.push(['Olas de {o} m', { o }]); } else s -= 20;
  } else if (quer === 'calmo' || perfil === 'familia') {
    if (calmo) { s += 14; motivos.push(['Mar calmo']); } else if (o >= 1.2) { s -= 18; contras.push(['Mar agitado ({o} m)', { o }]); }
  } else if (p.mar === 'aberto' && o >= 1.8) { s -= 10; contras.push(['Mar agitado ({o} m)', { o }]); }

  // chuva na zona (próx. 3 h)
  const z = estado?.zonas?.[zonaDe(p)];
  if (z?.chovendo) { s -= 30; contras.push(['Llueve ahora en la zona']); }
  else if (z) { if (z.chuva_prob_3h >= 60) { s -= 18; contras.push(['Lluvia probable en la zona']); } else if (z.chuva_prob_3h <= 20) { s += 4; motivos.push(['Sin lluvia prevista en la zona']); } }

  // perfil
  const tg = new Set(p.tags || []);
  if (perfil === 'familia') {
    if (p.criancas || tg.has('familia')) { s += 14; motivos.push(['Buena para chicos']); }
    if (p.acesso === 'trilha' || p.acesso === 'barco') s -= 25;
    if (tg.has('naturista')) s -= 60;
  } else if (perfil === 'casal') {
    if (tg.has('romantico') || tg.has('tranquilo') || p.segredo) { s += 12; motivos.push([p.segredo ? 'Escondida y poco conocida' : 'Tranquila, para ir en pareja']); }
  } else if (perfil === 'amigos') {
    if (tg.has('agitado') || tg.has('surf') || tg.has('gastronomico')) { s += 12; motivos.push(['Movida, buena para ir en grupo']); }
  } else if (perfil === 'sozinho') {
    if (tg.has('tranquilo') || tg.has('aventura') || p.segredo) { s += 10; motivos.push([tg.has('aventura') ? 'Para explorar a pie' : 'Tranquila para ir solo']); }
  }
  if (tg.has('naturista') && perfil !== 'casal' && perfil !== 'sozinho') s -= 30;

  // perfil de viagem (configuração inicial): ritmo, gostos, crianças pequenas, onde a pessoa se hospeda
  const { ritmo = null, gostos = new Set(), pequenos = false, base = null, transporte = null } = opts;
  if (ritmo === 'calmo') { s += (60 - v) * 0.25; if (tg.has('agitado')) s -= 6; }
  if (ritmo === 'agitado' && (tg.has('agitado') || (p.pop ?? 0) >= 0.8)) { s += 8; motivos.push(['Con movimiento, como te gusta']); }
  if (pequenos) { if (!calmo) s -= 10; if (p.acesso === 'trilha') s -= 20; }
  if (gostos.has('surf') && p.mar === 'aberto' && o >= 0.8 && quer !== 'ondas') { s += 8; motivos.push(['Olas para surfear ({o} m)', { o }]); }
  if (gostos.has('escondidos') && p.segredo) { s += 8; motivos.push(['Escondida y poco conocida']); }
  if (gostos.has('natureza') && !pequenos && (tg.has('aventura') || p.acesso === 'trilha')) s += 6;
  if (gostos.has('gastronomia') && tg.has('gastronomico')) s += 5;
  if (base && CENTRO_ZONA[base]) {
    const d = distKm(CENTRO_ZONA[base], p);
    s -= d * (carro ? 0.4 : transporte === 'pe' ? 1.2 : 0.6);
    if (d <= 8) motivos.push(['Cerca de donde te hospedás']);
  }
  // sem hospedagem informada, a pergunta é "de Floripa": Porto Belo e Bombinhas ficam a mais de 1 h do Centro
  if (!base && LITORAL_NORTE.includes(p.regiao)) s -= 28;
  else if (!base && FORA_DA_ILHA.includes(p.regiao)) s -= 6;
  if (transporte === 'onibus') { if (temOnibus(p.id)) { s += 6; motivos.push(['Llegás en colectivo']); } else s -= 8; }

  // acesso e trânsito
  if (!carro) {
    if (p.regiao !== 'continente' && FORA_DA_ILHA.includes(p.regiao) && base !== p.regiao) s -= 30;
    if (p.acesso === 'trilha') s -= 6;
  }
  if (p.acesso === 'trilha' && h >= 16) { s -= 15; contras.push(['Se llega por sendero: tarde para ir hoy']); }
  if (p.acesso === 'barco') s -= 8;
  if (p.acesso === 'trilha' && !perfil && quer === 'melhor') s -= 10;
  const rota = estado?.rotas?.rotas?.find((r) => r.id === ROTA_REGIAO[p.regiao]);
  if (carro && rota && estado.rotas.sentido === 'ida') {
    const extra = rota.usual_min != null ? rota.min - rota.usual_min : rota.atraso_min;
    if (extra >= 12) { s -= 10; contras.push(['Tránsito pesado para llegar (+{n} min)', { n: extra }]); }
    else motivos.push(['~{n} min en auto desde el Centro', { n: rota.min }]);
  }
  if (p.conferido === false) s -= 2; // dado novo, ainda não conferido pelo dono
  if (p.soPasseio) s -= 40; // praia de passeio (água do continente costuma dar imprópria): nunca "a melhor para ir agora"

  return { praia: p, nota: Math.round(s), valor: v, nivel: nivel(v), motivos: motivos.slice(0, 3), contras: contras.slice(0, 2), relacaoVento: rv, onda: o };
}

export function decidir(estado, opts = {}) {
  const h = opts.h ?? partesSP().h;
  const noite = h >= 19 || h < 6;
  const z = estado?.zonas ? Object.values(estado.zonas).filter((x) => x && typeof x === 'object' && 'chuva_prob_3h' in x) : [];
  const chuvaGeral = z.length ? z.every((x) => x.chuva_prob_3h >= 60) : (estado?.clima?.chuva_prob_6h ?? 0) >= 70;
  const lista = PRAIAS.map((p) => avaliar(estado, p, { ...opts, h })).sort((a, b) => b.nota - a.nota);
  return { noite, chuvaGeral, lista, top: lista.slice(0, 3) };
}

// Plano B: praia parecida (mesmo tipo de mar ou tags em comum), por perto, com lotação estimada bem menor.
export function planoB(estado, p, { h = partesSP().h, perfil = null } = {}) {
  const hh = Math.min(20, Math.max(7, h));
  const v0 = estimar(estado, p, hh);
  const tg = new Set(p.tags || []);
  const familia = perfil === 'familia' || p.criancas;
  // mesmo lado do canal: da Ilha para a Ilha, do continente para o continente (perto em linha reta não é perto de carro)
  const lado = (x) => (LITORAL_NORTE.includes(x.regiao) ? 'norte-sc' : FORA_DA_ILHA.includes(x.regiao) ? x.regiao : 'ilha');
  // praia de passeio só vira plano B de outra praia de passeio (não se troca uma praia de banho por elas)
  const cands = PRAIAS.filter((q) => q.id !== p.id && lado(q) === lado(p) && !(q.tags || []).includes('naturista') && q.acesso !== 'barco' && !(familia && q.acesso === 'trilha') && (!q.soPasseio || p.soPasseio))
    .map((q) => {
      const d = distKm(p, q), v = estimar(estado, q, hh);
      const parecida = (q.mar === p.mar ? 1 : 0) + (q.tags || []).filter((x) => tg.has(x)).length;
      return { praia: q, d, valor: v, nivel: nivel(v), pontos: v + d * 2.5 - parecida * 8 + (q.acesso === 'trilha' ? 8 : 0) };
    })
    .filter((x) => x.d <= 15 && x.valor <= v0 - 12)
    .sort((a, b) => a.pontos - b.pontos);
  // horários: chegar antes de lotar e sair antes do pico de volta
  const curva = curvaDoDia(estado, p);
  const lota = curva.find((x) => x.h >= hh && x.v >= 70);
  const pico = curva.reduce((a, b) => (b.v > a.v ? b : a), curva[0]);
  const esvazia = pico?.v >= 60 ? curva.find((x) => x.h > pico.h && x.v < 40) : null;
  return { valor: v0, alternativas: cands.slice(0, 3), chegarAntes: lota ? lota.h : null, pico: pico?.v >= 40 ? pico.h : null, esvazia: esvazia ? esvazia.h : null };
}

// Praias abrigadas do vento agora (vento forte = 18 km/h ou mais), as mais conhecidas primeiro.
// Praias do entorno de quem usa: o litoral norte só entra nas listas gerais de quem se hospeda lá (e vice-versa).
export const noEntorno = (p, base) => LITORAL_NORTE.includes(p.regiao) === LITORAL_NORTE.includes(base);

export function abrigadas(estado, limite = 6, base = null) {
  return PRAIAS.filter((p) => noEntorno(p, base) && relacaoVento(estado, p) === 'abrigada' && ventoNa(estado, p).kmh >= 18 && p.acesso !== 'barco' && !p.soPasseio)
    .sort((a, b) => b.pop - a.pop).slice(0, limite);
}
