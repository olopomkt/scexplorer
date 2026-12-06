// Roteiros por perfil (família, casal, sozinho, amigos), estilo, dias e carro, com várias opções; e o plano de chuva.
import { t, tx, hora, diaSemana, partesSP } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, img, link, esc, cab, chips, seg, comoChegar } from '../ui.js';
import { montarRoteiro, montarViagem, ESTILOS } from '../motor/roteiro.js';
import { REGIOES } from '../conteudo/lugares.js';
import { CATALOGO, CAT } from '../conteudo/catalogo.js';
import { lotacaoAgora } from '../motor/lotacao.js';
import { PERFIS } from './agora.js';
import { optsPerfil, estiloSugerido } from '../motor/perfil.js';

const MOMENTO = { manha: 'Mañana', almoco: 'Almuerzo', tarde: 'Tarde', por: 'Atardecer', noite: 'Noche' };
const destino = (l) => (l.tipo === 'praia' ? `/playa/${l.id}` : `/lugar/${l.id}`);

function linhaTempo(r) {
  return `<ol class="linha-t">${r.paradas.map((p) => p.vazio
    ? `<li><time>${hora(p.hora)}</time><i></i><span><b>${t(MOMENTO[p.momento])}</b><small>${t('Libre: elegí algo cerca.')}</small></span></li>`
    : `<li><time>${hora(p.hora)}</time><i></i><span>${link(destino(p.lugar), `<b>${esc(p.lugar.nome)}</b>`)}<small>${t(MOMENTO[p.momento])} · ${esc(tx(CAT[p.lugar.cat]) || '')}${p.lugar.bairro ? ` · ${esc(p.lugar.bairro)}` : ''} · ${esc(tx(p.lugar.txt))}${p.km ? ` · ${p.km} km` : ''}</small></span><a href="${comoChegar(p.lugar.nome)}" target="_blank" rel="noopener" aria-label="${t('Cómo llegar')}">${ic('navegar')}</a></li>`).join('')}</ol>`;
}
const idsDe = (r) => r.paradas.filter((p) => !p.vazio).map((p) => p.lugar.id).join(',');
const acoes = (r, titulo) => `<div class="r-acoes"><button type="button" class="btn-sec" data-meu-dia-varios="${idsDe(r)}">${ic('mais')}${t('Guardar en mi día')}</button><button type="button" class="btn-sec" data-compartilhar="/itinerarios" data-titulo="${esc(titulo)}" data-texto="${esc(r.paradas.filter((p) => !p.vazio).map((p) => `${hora(p.hora)} ${p.lugar.nome}`).join(' · '))}">${ic('externo')}${t('Compartir')}</button></div>`;

export const roteiros = {
  render(ctx) {
    const c = ctx.estado?.clima || {};
    const dias = (c.dias || []).slice(0, 3);
    const perfil = ctx.ui.perfil || prefs.perfil || 'todos';
    const estilo = ctx.ui.estilo || estiloSugerido();
    const nDias = +(ctx.ui.ndias || 1);
    const carro = (ctx.ui.carro || prefs.carro || 'sim') === 'sim';
    const opc = +(ctx.ui.opc || 0);
    const pf = perfil === 'todos' ? null : perfil;
    const { ritmo, gostos, horario, base, pequenos } = optsPerfil();
    const extra = { ritmo, gostos, horario, base, pequenos };
    const topo = `${chips('perfil', PERFIS.map(([v, r]) => [v, t(r)]), perfil)}
      ${chips('estilo', Object.entries(ESTILOS).map(([k, v]) => [k, tx(v)]), estilo)}
      <div class="r-linha">${seg('ndias', [['1', t('1 día')], ['2', t('{n} días', { n: 2 })], ['3', t('{n} días', { n: 3 })], ['5', t('{n} días', { n: 5 })]], String(nDias))}${seg('carro', [['sim', t('Con auto')], ['nao', t('Sin auto')]], carro ? 'sim' : 'nao')}</div>
      ${chips('opc', [['0', t('Opción {x}', { x: 'A' })], ['1', t('Opción {x}', { x: 'B' })], ['2', t('Opción {x}', { x: 'C' })]], String(opc))}`;
    let corpo;
    if (nDias === 1) {
      const di = +(ctx.ui.dia ?? 0);
      const dia = dias[di];
      const por = di === 0 ? c.astro?.por : c.astro?.amanha?.por || c.astro?.por;
      const r = montarRoteiro({ ...extra, dia, estilo, por, perfil: pf, carro, variante: opc * 7 + di });
      const ocup = lotacaoAgora(ctx.estado);
      const media = Math.round(ocup.reduce((s, p) => s + p.valor, 0) / ocup.length);
      const titulo = r.chuva ? t('Floripa bajo techo') : t('{e} de Floripa', { e: tx(ESTILOS[estilo]) });
      corpo = `<div class="dias">${dias.map((d, i) => `<button type="button" data-chip="dia" data-v="${i}" class="${i === di ? 'on' : ''}" aria-pressed="${i === di}">${i === 0 ? t('Hoy') : i === 1 ? t('Mañana') : esc(diaSemana(d.data))}<small>${d.max}° · ${d.prob}%</small></button>`).join('')}</div>
        <article class="rcard vidro">
          <div class="ft foto escuro-fixo">${img(r.chuva ? 'beiraNoite' : 'ensPor')}<span class="sug">${r.chuva ? t('Plan con lluvia') : t('Sugerido para hoy')}</span><h2>${titulo}</h2>
            <div class="meta-r"><span>${t('1 día')}</span>${di === 0 && media > 0 ? `<span>${t('Ocupación media')}: ${media}%</span>` : ''}<span>${t('Atardecer')} ${hora(por)}</span></div></div>
          ${linhaTempo(r)}${acoes(r, titulo)}
        </article>`;
    } else {
      const v = montarViagem({ ...extra, nDias, dias, astro: c.astro || {}, estilo, perfil: pf, carro, variante: opc });
      corpo = v.map((r, i) => {
        const nome = tx(REGIOES[r.zona]) || '';
        const titulo = t('Día {n} · {z}', { n: i + 1, z: nome });
        return `<article class="rcard vidro"><div class="cab-r"><b>${esc(titulo)}</b><small>${r.dia ? `${i === 0 ? t('Hoy') : i === 1 ? t('Mañana') : esc(diaSemana(r.dia.data))} · ${r.dia.max}° · ${r.dia.prob}%` : t('sin pronóstico todavía')}${r.chuva ? ` · ${t('Plan con lluvia')}` : ''}</small></div>${linhaTempo(r)}${acoes(r, titulo)}</article>`;
      }).join('');
    }
    return `${cab(t('Itinerarios'))}${topo}${corpo}
      <p class="rodape-m">${t('Armado por reglas con el pronóstico, tu perfil y la distancia entre paradas, sin IA. Siempre lugares reales: confirmá horarios antes de ir.')}</p>`;
  },
};

export const chuva = {
  classe: 'sem-topo',
  render(ctx) {
    const c = ctx.estado?.clima || {};
    const cobertos = CATALOGO.filter((l) => l.chuva && l.tipo !== 'praia').sort((a, b) => (b.top ? 1 : 0) - (a.top ? 1 : 0)).slice(0, 14);
    const r = montarRoteiro({ dia: c.dias?.[0], por: c.astro?.por, chuvaForcada: true, perfil: prefs.perfil && prefs.perfil !== 'todos' ? prefs.perfil : null });
    const prob = c.chuva_prob_6h ?? 0;
    return `
      <div class="chuva-topo foto escuro-fixo">${img('beiraNoite', 1200)}
        <button type="button" class="btn-c vidro volta-abs" data-voltar aria-label="${t('Volver')}">${ic('voltar')}</button>
        ${ic('chuva')}<h1>${t('Día de lluvia')}</h1><p>${prob >= 50 ? t('Probabilidad de {p}% en las próximas 6 horas.', { p: prob }) : t('Hoy el pronóstico no indica lluvia fuerte. Igual, este es el plan B.')}</p></div>
      <div class="opc">${cobertos.map((l) => link(destino(l), `${ic(CAT[l.cat]?.ic || 'loja')}<span><b>${esc(l.nome)}</b><small>${esc(tx(CAT[l.cat]))} · ${esc(tx(l.txt))}</small></span>${ic('seta', 'seta')}`, 'vidro')).join('')}</div>
      <article class="rcard vidro"><div class="cab-r"><b>${t('Itinerario bajo techo')}</b><small>${t('para hoy')}</small></div>${linhaTempo(r)}</article>
      <p class="rodape-m">${t('Horarios de apertura: confirmá en el lugar antes de ir.')}</p>`;
  },
};
export { partesSP, link };
