// Clima e mar: previsão hora a hora e dos próximos dias, maré, sol, lua e ondas.
import { t, num, hh, hora, diaSemana, partesSP, rumo } from '../i18n.js';
import { ic, icTempo, cab, seg, esc, nivelUV, link, COND } from '../ui.js';
import { abrigadas } from '../motor/decisor.js';
import { optsPerfil } from '../motor/perfil.js';
import { REGIOES } from '../conteudo/lugares.js';
import { tx } from '../i18n.js';
import { mar } from './cena.js';
import { NOME_ZONA } from '../motor/clima-zona.js';
import { escolherZona } from '../dados/clima-local.js';
import { seloDado, cardClima, previsaoDias } from './comum.js';

const LUA = { nova: 'Nueva', crescente: 'Creciente', quarto_crescente: 'Cuarto creciente', gibosa_crescente: 'Gibosa creciente', cheia: 'Llena', gibosa_minguante: 'Gibosa menguante', quarto_minguante: 'Cuarto menguante', minguante: 'Menguante' };

// Curva da maré do dia a partir dos eventos (cosseno entre alta e baixa consecutivas).
function curvaMare(eventos, data) {
  const ev = eventos.map((e) => ({ ...e, ms: new Date(e.t).getTime() })).sort((a, b) => a.ms - b.ms);
  const ini = new Date(`${data}T00:00:00-03:00`).getTime(), fim = ini + 864e5;
  const W = 300, H = 110, alt = (m) => 92 - m * 80;
  const pts = [];
  for (let ms = ini; ms <= fim; ms += 15 * 60e3) {
    const i = ev.findIndex((e) => e.ms > ms);
    if (i <= 0) continue;
    const a = ev[i - 1], b = ev[i], f = (ms - a.ms) / (b.ms - a.ms);
    const m = a.m + (b.m - a.m) * (1 - Math.cos(Math.PI * f)) / 2;
    pts.push([((ms - ini) / 864e5) * W, alt(m)]);
  }
  if (pts.length < 2) return '';
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  const agora = Date.now();
  let marca = '';
  if (agora >= ini && agora <= fim) {
    const x = ((agora - ini) / 864e5) * W; const p = pts.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a));
    marca = `<line class="agora-l" x1="${x}" y1="8" x2="${x}" y2="${H - 12}"/><circle class="pt" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5"/><text x="${Math.min(x + 7, W - 40)}" y="16">${t('Ahora')}</text>`;
  }
  const eixo = [0, 6, 12, 18].map((h) => `<text class="eixo-t" x="${(h / 24) * W + 2}" y="${H - 1}">${hh(h)}</text>`).join('');
  return `<svg class="mare" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="area" d="${d}L${pts[pts.length - 1][0]} ${H - 12}L${pts[0][0]} ${H - 12}Z"/><path class="linha" d="${d}"/>${marca}${eixo}</svg>`;
}

// Seta do vento: a direção do dado é DE ONDE vem; a seta aponta PARA ONDE sopla.
const seta = (grau) => (grau == null ? '' : `<svg class="seta-v" viewBox="0 0 12 12" style="transform:rotate(${(grau + 180) % 360}deg)" aria-hidden="true"><path d="M6 1 10 10 6 8 2 10Z"/></svg>`);
const AR = { 1: ['Buena', 'ok'], 2: ['Moderada', 'ok'], 3: ['Mala para sensibles', 'mid'], 4: ['Mala', 'bad'], 5: ['Muy mala', 'bad'], 6: ['Peligrosa', 'bad'] };

function cardVentoAr(c, e) {
  if (c.vento_kmh == null) return '';
  const abr = abrigadas(e, 6, optsPerfil().base);
  const forte = (c.rajada_kmh ?? 0) >= 45;
  const ar = c.ar?.indice ? AR[c.ar.indice] : null;
  return `<div class="mar-card vidro"><div class="det-cab"><b>${t('Viento y aire')}</b><small>${t('ahora')}</small></div>
    <div class="vento-ar">
      <div class="va-dir">${seta(c.vento_grau)}<b>${c.vento_kmh}<small> km/h</small></b><span>${t('desde el {d}', { d: rumo(c.vento_dir) })}</span></div>
      <ul>
        <li>${t('Ráfagas')} <b class="${forte ? 'alto' : ''}">${c.rajada_kmh ?? '–'} km/h</b></li>
        ${c.rajada_max_hoje != null ? `<li>${t('Ráfaga máx. hoy')} <b>${c.rajada_max_hoje} km/h</b></li>` : ''}
        ${c.visib_km != null ? `<li>${t('Visibilidad')} <b>${num(c.visib_km, 0)} km</b></li>` : ''}
        ${ar ? `<li>${t('Calidad del aire')} <b><span class="tag ${ar[1]}">${t(ar[0])}</span></b></li>` : ''}
      </ul>
    </div>
    ${forte ? `<p class="det-pico">${t('Viento fuerte: en el mar abierto, kayak y stand up quedan peligrosos. Buscá playas protegidas.')}</p>` : ''}
    ${abr.length ? `<div class="abrigo"><small>${t('Protegidas del viento ahora')}</small><div class="chips solto">${abr.map((p) => link(`/playa/${p.id}`, esc(p.nome))).join('')}</div></div>` : ''}
  </div>`;
}

function cardZonas(e) {
  const z = e?.zonas; if (!z) return '';
  const lista = Object.entries(NOME_ZONA).filter(([k]) => z[k]);
  if (!lista.length) return '';
  return `<div class="mar-card vidro"><div class="det-cab"><b>${t('Por zona')}</b><small>${t('ahora · lluvia próx. 3 h')}</small></div>
    <p class="det-pico">${t('Tocá una zona para ver el clima de ahí.')}</p>
    <div class="zonas">${lista.map(([k, n]) => { const v = z[k]; return `<button type="button" class="zona" data-zona-clima="${k}" aria-pressed="${k === (e.clima_zona || 'centro')}"><span>${t(n)}</span>${icTempo(v.icone)}<b>${v.temp}°</b><em>${seta(v.vento_grau)}${v.vento_kmh}<small> km/h</small></em><i class="${v.chovendo || v.chuva_prob_3h >= 50 ? 'chove' : ''}">${ic('gota')}${v.chovendo ? t('Llueve') : `${v.chuva_prob_3h}%`}</i></button>`; }).join('')}</div>
  </div>`;
}

// "Jue 11" (botão do dia) ou "jueves 11" (título da maré).
const rotuloDia = (data, curto = true) => { const s = `${diaSemana(data, curto)} ${+data.slice(8, 10)}`; return curto ? s.charAt(0).toUpperCase() + s.slice(1) : s; };

// Resumo de um dia que não é hoje: só o que veio da fonte (campo ausente = linha fora).
function cardResumoDia(d, ondaMax) {
  if (!d) return '';
  const li = [
    `<li>${ic('gota')}${t('Lluvia')} <b>${d.prob != null ? `${d.prob}% · ` : ''}${num(d.mm)} mm</b></li>`,
    d.uv != null ? `<li>${ic('sol')}${t('UV máx.')} <b class="${d.uv >= 6 ? 'alto' : ''}">${num(d.uv, 0)} · ${t(nivelUV(d.uv))}</b></li>` : '',
    d.vento_max != null ? `<li>${ic('vento')}${t('Viento máx.')} <b>${d.vento_max} km/h${d.rajada_max ? ` · ${t('ráfagas')} ${d.rajada_max}` : ''}</b></li>` : '',
    ondaMax != null ? `<li>${ic('ondas')}${t('Olas máx. (este de la Isla)')} <b>${num(ondaMax)} m</b></li>` : '',
  ].join('');
  return `<div class="mar-card vidro dia-res"><div class="det-cab"><b>${t('Resumen del día')}</b><small>${esc(d.fonte || 'WeatherAPI')}</small></div>
    <div class="dr-top">${icTempo(d.icone)}<div><b>${d.max}° <em>${d.min}°</em></b><span>${t(COND[d.cond] || 'Nublado')}</span></div></div>
    <ul class="dr-l">${li}</ul></div>`;
}

// Dias sem "hora por hora": pontos de 3 em 3 horas (temperatura, céu e chance de chuva).
function cardCada3h(d) {
  if (!d?.h3?.length) return '';
  return `<div class="mar-card vidro"><div class="det-cab"><b>${t('Cada 3 horas')}</b><small>${esc(d.fonte || 'WeatherAPI')}</small></div>
    <div class="horas-prev">${d.h3.map((x) => `<div><small>${hh(x.h)}</small>${icTempo(x.icone)}<b>${x.temp}°</b><em class="${x.prob >= 50 ? 'chove' : ''}">${x.prob ? `${x.prob}%` : '&nbsp;'}</em></div>`).join('')}</div></div>`;
}

export const clima = {
  render(ctx) {
    const e = ctx.estado, c = e?.clima || {}, m = e?.mar || {};
    const { data } = partesSP();
    // Hoje, amanhã e os dias seguintes que o coletor trouxer (até 5): 'hoy', 'manana', 'd2', 'd3', 'd4'.
    const dias = (c.dias || []).filter((d) => d.data >= data);
    const opcoes = dias.map((d, i) => [i === 0 ? 'hoy' : i === 1 ? 'manana' : `d${i}`, i === 0 ? t('Hoy') : i === 1 ? t('Mañana') : rotuloDia(d.data)]);
    if (!opcoes.length) opcoes.push(['hoy', t('Hoy')]);
    const dia = opcoes.some(([v]) => v === ctx.ui.dia) ? ctx.ui.dia : 'hoy';
    const idx = opcoes.findIndex(([v]) => v === dia);
    const d = dias[idx] || null;
    const alvo = idx === 0 ? data : d?.data || data;
    const eventos = (m.mare?.eventos || []).filter((x) => x.t.slice(0, 10) === alvo);
    const horas = idx >= 2 ? [] : (c.horas || []).filter((x) => idx === 0 ? true : x.t.slice(0, 10) === alvo).slice(0, 12);
    const ond = Object.entries(m.regioes || {});
    const cor = (o) => (o >= 1.5 ? ['alta', 'bad', 'Agitado'] : o >= 1 ? ['media', 'mid', 'Moderado'] : ['baixa', 'ok', 'Calmo']);
    const astro = idx === 0 ? c.astro
      : idx === 1 ? { ...c.astro, ...(c.astro?.amanha || {}), ...(d?.lua ? { lua: d.lua, lua_ilum: d.lua_ilum } : {}) }
        : { nascer: d?.nascer, por: d?.por, lua: d?.lua || null, lua_ilum: d?.lua_ilum || 0 };
    const tituloMare = idx === 0 ? t('Marea de hoy') : idx === 1 ? t('Marea de mañana') : t('Marea del {d}', { d: rotuloDia(alvo, false) });
    const ondaDia = (m.dias || []).find((x) => x.data === alvo)?.onda_max;
    return `${cab(t('Clima y mar'))}
      <div class="seg-dias">${seg('dia', opcoes, dia)}</div>
      ${idx === 0 ? cardClima(e) : cardResumoDia(d, ondaDia)}
      ${idx >= 2 ? cardCada3h(d) : `<div class="mar-card vidro"><div class="det-cab"><b>${t('Hora por hora')}</b><small>${t(NOME_ZONA[e?.clima_zona] || NOME_ZONA.centro)}</small></div>
        <div class="horas-prev">${horas.map((x) => `<div><small>${hh(+x.t.slice(11, 13))}</small>${icTempo(x.icone)}<b>${x.temp}°</b><em class="${x.prob >= 50 ? 'chove' : ''}">${x.prob ? `${x.prob}%` : '&nbsp;'}</em>${x.uv >= 6 ? `<i class="uvh">UV ${num(x.uv, 0)}</i>` : '<i>&nbsp;</i>'}${x.vento != null ? `<i class="vh${x.rajada >= 45 ? ' forte' : ''}">${seta(x.grau)}${x.vento}</i>` : ''}</div>`).join('')}</div>
        ${horas.some((x) => x.vento != null) ? `<p class="det-pico">${t('Última fila: viento en km/h y hacia dónde sopla la flecha.')}</p>` : ''}</div>`}
      ${idx === 0 ? cardZonas(e) + cardVentoAr(c, e) : ''}
      <div class="mar-card vidro"><div class="det-cab"><b>${t('Próximos días')}</b></div>${previsaoDias(e)}</div>
      <div class="mar-card vidro">
        <div class="det-cab"><b>${tituloMare}</b><small>${t('altura en metros')}</small></div>
        ${eventos.length ? curvaMare(m.mare.eventos, alvo) : ''}
        <div class="mare-ev">${eventos.length ? eventos.map((x) => `<div><small>${t(x.tipo === 'alta' ? 'Pleamar' : 'Bajamar')}</small><b>${hora(x.t)} · ${num(x.m)} m</b></div>`).join('') : `<div><small>${t('Sin tabla de mareas por ahora.')}</small></div>`}</div>
      </div>
      <div class="tri">
        <div class="vidro"><small>${ic('nascer')}${t('Sol')}</small><b>${hora(astro?.nascer)} · ${hora(astro?.por)}</b></div>
        <div class="vidro"><small><span class="lua"></span>${t('Luna')}</small><b>${astro?.lua ? t(LUA[astro.lua]) : '–'}${astro?.lua_ilum ? ` · ${astro.lua_ilum}%` : ''}</b></div>
        <div class="vidro"><small>${ic('termo')}${t('Agua')}</small><b>${m.agua_c ?? '–'}°</b></div>
      </div>
      <div class="ondas-r vidro">
        <div class="det-cab"><b>${m.regioes_iguais ? t('Olas') : t('Olas por región')}</b><small>${t('ahora')}</small></div>
        ${m.onda_m != null ? `<div class="mar-cx" data-anim>${mar(m.onda_m, 'painel')}<b>${num(m.onda_m)} m</b><small>${t(cor(m.onda_m)[2])}</small></div>` : ''}
        ${m.regioes_iguais || !ond.length
          ? (() => { const [n, tg, r] = cor(m.onda_m ?? 0); return `<div class="onda"><span>${t('Isla')}</span><div class="barra"><i style="width:${Math.min(100, (m.onda_m ?? 0) * 45)}%;background:var(--a-${n})"></i></div><b>${num(m.onda_m)} m</b><span class="tag ${tg}">${t(r)}</span></div><p class="det-pico">${t('El pronóstico no distingue las zonas hoy. Las playas de bahía suelen estar más calmas.')}</p>`; })()
          : ond.map(([k, v]) => { const [n, tg, r] = cor(v.onda_m); return `<div class="onda"><span>${esc(tx(REGIOES[k]))}</span><div class="barra"><i style="width:${Math.min(100, v.onda_m * 45)}%;background:var(--a-${n})"></i></div><b>${num(v.onda_m)} m</b><span class="tag ${tg}">${t(r)}</span></div>`; }).join('')}
      </div>
      <p class="rodape-m">${m.fonte === 'Open-Meteo' ? t('Clima: WeatherAPI y OpenWeather. Lluvia medida: Cemaden y aeropuerto (METAR). Mar y mareas: Open-Meteo (modelo). Las mareas son de previsión: pueden variar unos minutos.') : t('Clima, mar y mareas: WeatherAPI. Las mareas son de previsión: pueden variar unos minutos.')}${dias.some((x) => x.fonte === 'Open-Meteo') ? ` ${t('Pronóstico a partir del 4.º día: Open-Meteo.')}` : ''}</p>${seloDado(e, 'baixo')}`;
  },
  depois(raiz) {
    raiz.querySelectorAll('[data-zona-clima]').forEach((b) => b.addEventListener('click', () => {
      escolherZona(b.dataset.zonaClima);
      b.dispatchEvent(new CustomEvent('sce-render', { bubbles: true }));
      window.scrollTo({ top: 0 }); // o cartão do tempo, que mudou, fica no alto
    }));
  },
};
export { nivelUV, diaSemana };
