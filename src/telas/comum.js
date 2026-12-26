// Blocos usados por várias telas.
import { t, tn, num, hh, hora, horaData, rumo, diaSemana, haTempo } from '../i18n.js';
import { ic, icTempo, link, esc, COND, nivelUV, TAG_TRANSITO, COR_TRANSITO } from '../ui.js';
import { idadeMin } from '../dados/estado.js';
import { vias, ordenarVias, ruim } from '../motor/vias.js';
import { calor, tempoVivo, fluxo } from './cena.js';
import { NOME_ZONA, zonasComChuva } from '../motor/clima-zona.js';

// Selo da origem do dado: exemplo, sem sinal ou atrasado. Real e em dia = nada.
export function seloDado(estado, cls = '') {
  if (!estado) return '';
  if (estado.fonte === 'demo') return `<span class="selo ${cls}">${ic('info')}${t('Datos de ejemplo')}</span>`;
  const idade = idadeMin(estado);
  if (estado.offline) return `<span class="selo ${cls}" role="status">${ic('info')}${t('Sin conexión · datos de {h}', { h: horaData(estado.atualizado) })}</span>`;
  if (idade != null && idade > 40) return `<span class="selo ${cls}">${ic('relogio')}${t('Actualizado {x}', { x: haTempo(estado.atualizado) })}</span>`;
  return '';
}

export function resumoTransito(estado) {
  const tr = vias(estado);
  const ruins = ordenarVias(tr.filter(ruim));
  const medios = ordenarVias(tr.filter((x) => x.estado === 'moderado'));
  const geral = ruins.length ? 'pesado' : medios.length ? 'moderado' : 'livre';
  const titulo = { livre: 'Flujo libre', moderado: 'Flujo moderado', pesado: 'Flujo lento' }[geral];
  const nomes = [...new Set([...ruins, ...medios].map((x) => (x.ref && x.ref !== x.via ? `${tn(x.via)}` : tn(x.via))))];
  const texto = nomes.length ? t('Más lento en: {v}.', { v: nomes.slice(0, 4).join(', ') + (nomes.length > 4 ? ` (+${nomes.length - 4})` : '') }) : t('Sin demoras en las rutas y avenidas principales.');
  return { geral, titulo: t(titulo), texto, cor: COR_TRANSITO[geral], nRuins: ruins.length };
}

// Placa da rodovia: BR e SC em cores diferentes para distinguir federal de estadual (estilo em ux.css)
export const placaVia = (ref) => (ref ? `<span class="placa ${ref.startsWith('BR') ? 'br' : 'sc'}">${esc(ref)}</span>` : '');

// Linha de uma via (trecho ou corredor): placa, nome, onde, quanto tempo e o estado.
export function linhaTrecho(tr) {
  const [cls, rot] = TAG_TRANSITO[tr.estado] || TAG_TRANSITO.livre;
  const atraso = tr.fonte === 'corredor' ? Math.max(0, tr.min - (tr.livre_min ?? tr.min)) : tr.atraso_min;
  const tag = tr.estado === 'fechado' ? t(rot) : atraso >= 2 ? `+${atraso} min` : tr.estado === 'livre' ? t('Libre') : t(rot);
  const nome = tr.ref && tr.via.trim() === tr.ref ? '' : tn(tr.via);
  const onde = tr.de && tr.para ? `${esc(tn(tr.de))} → ${esc(tn(tr.para))}` : tr.bairro ? esc(tr.bairro) : '';
  const medida = tr.fonte === 'corredor'
    ? `${num(tr.km)} km · ${t('{n} min', { n: tr.min })}${tr.livre_min != null && tr.min > tr.livre_min ? ` (${t('libre')} ${tr.livre_min})` : ''}${tr.lentos?.length ? ` · ${tr.lentos.length === 1 ? t('1 punto lento') : t('{n} puntos lentos', { n: tr.lentos.length })}` : ''}`
    : `${num(tr.km)} km · ${tr.vel} km/h`;
  return `<div class="trecho via-l${tr.rodovia ? ' rod' : ''}" style="--c:${COR_TRANSITO[tr.estado]}"><span class="q" style="--c:${COR_TRANSITO[tr.estado]}">${tr.ref ? placaVia(tr.ref) : ic(tr.praia ? 'guarda' : 'carro')}</span>
    <div><b>${nome ? esc(nome) : esc(tr.ref)}</b><small>${[onde, medida].filter(Boolean).join(' · ')}</small></div><span class="tag ${cls}">${tag}</span>${fluxo(tr.estado)}</div>`;
}

// De onde sai o "llueve / no llueve": medidor perto, dois modelos de acordo ou fontes divididas. E onde chove agora.
export function notaChuva(estado) {
  const c = estado?.clima;
  if (!c || c.chovendo == null) return '';
  const m = c.medidor, onde = m?.nome === 'aeroporto' ? t('Aeropuerto') : m?.nome;
  const base = c.certeza === 'medida' && m
    ? m.min == null ? t(c.chovendo ? 'Llueve: medido en la última hora en {m}' : 'Sin lluvia: medido en la última hora en {m}', { m: esc(onde) })
    : t(c.chovendo ? 'Llueve: medido hace {n} min en {m}' : 'Sin lluvia: medido hace {n} min en {m}', { m: esc(onde), n: m.min })
    : c.certeza === 'estimada' ? t(c.chovendo ? 'Lluvia estimada: dos fuentes coinciden' : 'Sin lluvia: dos fuentes coinciden') : t('Las fuentes no coinciden: puede haber chaparrones cerca');
  const outras = zonasComChuva(estado, estado.clima_zona || 'centro');
  return `<div class="clima-n"><span>${ic(c.certeza === 'medida' ? 'check' : 'info')}${base}</span>${c.trovoada_perto ? `<span class="al">${ic('alerta')}${t('Tormenta cerca: si oís truenos, salí del agua')}</span>` : ''}${outras.length ? `<span>${ic('chuva')}${t('Llueve ahora: {z}', { z: outras.map((k) => t(NOME_ZONA[k])).join(', ') })}</span>` : ''}</div>`;
}

export function cardClima(estado, { compacto = false } = {}) {
  const c = estado?.clima;
  if (!c) return '';
  const uv = c.dia ? c.uv : c.uv_max_hoje;
  const uvRot = c.dia ? 'UV' : t('UV máx.');
  return link('/clima', `
    <div><div class="ag">${t('Ahora')} · ${t(NOME_ZONA[estado.clima_zona] || NOME_ZONA.centro)}</div>
      <div class="tt"><div class="t">${c.temp}°</div>${tempoVivo(c.icone)}</div>
      <div class="d">${t(COND[c.cond] || 'Nublado')}${compacto ? '' : ` · ${t('máx.')} ${c.max}° ${t('mín.')} ${c.min}°`}</div></div>
    <ul>
      <li>${ic('termo')}${t('Sensación')} <b>${c.sensacao}°</b></li>
      <li>${ic('sol')}${uvRot} <b class="${uv >= 6 ? 'alto' : ''}">${num(uv, 0)} · ${t(nivelUV(uv))}</b></li>
      <li>${ic('vento')}${t('Viento')} <b>${c.vento_kmh} km/h ${esc(rumo(c.vento_dir))}</b></li>
      <li>${ic('gota')}${t('Humedad')} <b>${c.umidade}%</b></li>
    </ul>${notaChuva(estado)}${calor(estado)}`, 'clima-m vidro');
}

export function previsaoDias(estado) {
  const dias = estado?.clima?.dias || [];
  return `<div class="prev" style="--n:${Math.max(1, dias.length)}">${dias.map((d, i) => `<div><b>${i === 0 ? t('Hoy') : esc(diaSemana(d.data))}</b>${icTempo(d.icone)}<span>${d.max}° <em>${d.min}°</em></span><small>${d.prob >= 30 ? `${ic('gota')}${d.prob}%` : '&nbsp;'}</small></div>`).join('')}</div>`;
}

export const vazio = (texto) => `<p class="vazio">${texto}</p>`;
export { hh };

// Selos discretos do cartão (12/2026, pedido do dono para GCR): "Playa secreta" (praia com segredo:true) e o
// ambiente do lugar (vibe: 'tranquila' | 'agitada', vindo da pesquisa cruzada). Sem vibe na fonte, sem etiqueta.
export const ROT_VIBE = { tranquila: 'Ambiente tranquilo', agitada: 'Ambiente animado' };
// praia: true quando a lista é só de praias (a tela Praias não traz tipo/cat, que o catálogo acrescenta)
export function selosLugar(x, { praia = false } = {}) {
  const s = [
    x.segredo && (praia || x.tipo === 'praia' || x.cat === 'praia') ? `<span class="tag mid">${ic('alvo')}${t('Playa secreta')}</span>` : '',
    ROT_VIBE[x.vibe] ? `<span class="tag neu">${t(ROT_VIBE[x.vibe])}</span>` : '',
  ].filter(Boolean);
  return s.length ? `<span class="ml-selos">${s.join('')}</span>` : '';
}
