// Horário de funcionamento lido do texto do catálogo (`horario.texto`, em português, com fonte), sem rede e sem DOM.
// Só 22 lugares têm horário hoje (museus, shoppings, diversão coberta, alguns restaurantes): é o que mais importa no
// dia de chuva (museu fecha segunda; shopping no domingo só abre a alimentação). Formatos conferidos um a um:
//   "Ter–sex 10h–18h; sáb 10h–15h; fecha feriados" · "seg a sex, 8h–18h; fechado sáb e dom" · "Ter–dom 13h–20h"
//   "Dez–fev: seg–sex 10h–20h; fins de semana e feriados 10h–16h; fecha às terças" · "atendimento diário 14h–20h"
//   "1º domingo do mês, 11h–22h" (feira) · "fecha 25/12 e 01/01" · "Conforme a agenda" (= não se sabe → null).
// Regra de segurança: na dúvida devolve null (o motor segue como antes). Dia não citado num texto que cita dias = fechado.
const DIAS = { seg: 1, ter: 2, qua: 3, qui: 4, sex: 5, sab: 6, dom: 0 };
const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// nomes completos e abreviados (seg, segunda, segunda-feira, terças, sáb, sábado, domingos…), nunca prefixo solto
const NOME = '(seg|ter|qua|qui|sex|sab|dom)(?:unda|ca|rta|nta|ta|ado|ingo)?s?(?:-feiras?)?';
const RE_DIAS = new RegExp(`\\b${NOME}\\b(?:\\s*(?:–|-|a|ate)\\s*\\b${NOME}\\b)?`, 'g');

function diasDe(seg) {
  const s = semAcento(seg);
  const out = new Set();
  if (/\bdiari|todos os dias|\btodo dia/.test(s)) [0, 1, 2, 3, 4, 5, 6].forEach((d) => out.add(d));
  if (/fins? de semana/.test(s)) { out.add(6); out.add(0); }
  for (const m of s.matchAll(RE_DIAS)) {
    const a = DIAS[m[1]], b = m[2] != null ? DIAS[m[2]] : a;
    for (let d = a; ; d = (d + 1) % 7) { out.add(d); if (d === b) break; }
  }
  return out;
}
const horaMin = (h, m) => +h * 60 + (+m || 0);
function faixasDe(seg) {
  const out = [];
  for (const m of seg.matchAll(/(\d{1,2})h(\d{2})?\s*(?:–|-|às|a)\s*(\d{1,2})h(\d{2})?/g)) {
    const ini = horaMin(m[1], m[2]);
    let fim = horaMin(m[3], m[4]);
    if (fim <= ini) fim += 24 * 60; // 18h–0h
    out.push([ini, fim]);
  }
  return out;
}

const CACHE = new Map();
// { dias: {0..6: [[ini, fim], …] ([] = fechado)}, fechaDatas: ['12-25', …] } · { mensal: {n, dow, faixas} } · null
export function lerHorario(texto) {
  if (!texto) return null;
  if (CACHE.has(texto)) return CACHE.get(texto);
  const s0 = texto.replace(/\([^)]*\)/g, ' ');
  let out = null;
  if (!(/conforme a agenda|hora marcada/i.test(s0) && !/di[aá]rio/i.test(s0))) {
    const sem = new Map();
    const fechaDias = new Set();
    const fechaDatas = [];
    let mensal = null, algumDia = false, geral = null;
    for (const seg of s0.split(/;|\.\s/)) {
      const ss = semAcento(seg);
      if (/\bfecha/.test(ss)) {
        for (const d of diasDe(seg)) fechaDias.add(d);
        for (const m of seg.matchAll(/(\d{2})\/(\d{2})/g)) fechaDatas.push(`${m[2]}-${m[1]}`);
        continue;
      }
      if (/por mes|do mes/.test(ss)) { // "1º domingo do mês" vale; "um domingo por mês (a confirmar)" não
        const m = /(\d)\s*[ºo°]\s*(seg|ter|qua|qui|sex|sab|dom)/.exec(ss);
        if (m && /do mes/.test(ss)) mensal = { n: +m[1], dow: DIAS[m[2]], faixas: faixasDe(seg) };
        continue;
      }
      const fx = faixasDe(seg);
      if (!fx.length) continue;
      const ds = diasDe(seg);
      if (!ds.size && /feriado/.test(ss)) continue; // horário só de feriado não vale para dia comum
      if (!ds.size) { geral = [...(geral || []), ...fx]; continue; }
      algumDia = true;
      for (const d of ds) sem.set(d, [...(sem.get(d) || []), ...fx]);
    }
    if (mensal) out = { mensal, fechaDatas };
    else if (algumDia || geral) {
      const dias = {};
      for (let d = 0; d < 7; d++) dias[d] = fechaDias.has(d) ? [] : sem.get(d) || geral || [];
      out = { dias, fechaDatas };
    }
  }
  CACHE.set(texto, out);
  return out;
}

const diaDaSemana = (data) => new Date(`${data}T12:00:00-03:00`).getUTCDay();
// Faixas abertas do lugar naquela data ([] = fechado o dia todo; null = não se sabe).
export function faixasNoDia(l, data) {
  const h = data ? lerHorario(l?.horario?.texto) : null;
  if (!h) return null;
  if (h.fechaDatas?.includes(data.slice(5))) return [];
  const dow = diaDaSemana(data);
  if (h.mensal) return dow === h.mensal.dow && Math.ceil(+data.slice(8, 10) / 7) === h.mensal.n ? h.mensal.faixas : [];
  return h.dias[dow] || [];
}
// Aberto às `min` (minutos do dia) com pelo menos `fica` minutos até fechar? true/false; null = não se sabe.
// Devolve também a hora em que fecha (para o "por qué" da parada).
export function abertoAs(l, data, min, fica = 45) {
  const fx = faixasNoDia(l, data);
  if (fx == null) return null;
  const f = fx.find(([a, b]) => min >= a && min + fica <= b);
  return f ? { aberto: true, fecha: f[1] % (24 * 60) } : { aberto: false, fecha: null };
}
export const fechadoNoDia = (l, data) => { const fx = faixasNoDia(l, data); return fx != null && !fx.length; };
