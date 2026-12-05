// Trânsito: mapa das vias (TomTom), trechos por região, incidentes do momento e tempo de viagem a partir do Centro.
import { t, tn, hora, num } from '../i18n.js';
import { ic, cab, seg, esc, TAG_TRANSITO } from '../ui.js';
import { mapaVivo } from '../mapa.js';
import { seloDado, resumoTransito, linhaTrecho, vazio } from './comum.js';

const GRUPOS = [['norte', 'Norte de la Isla'], ['leste', 'Este y Lagoa'], ['sul', 'Sur y aeropuerto'], ['centro', 'Centro y puentes'],
  ['continente', 'Continente'], ['palhoca', 'Palhoça'], ['gcr', 'Gob. Celso Ramos']];
export const TIPO_INC = {
  acidente: ['Accidente', 'alerta'], congestionamento: ['Embotellamiento', 'carro'], fechada: ['Vía cerrada', 'x'], obras: ['Obras', 'alerta'],
  faixa: ['Carril cerrado', 'alerta'], alagamento: ['Calle inundada', 'gota'], perigo: ['Condición peligrosa', 'alerta'], quebrado: ['Vehículo detenido', 'carro'], outro: ['Incidente', 'info'],
};

export function linhaIncidente(i) {
  const [rot, icone] = TIPO_INC[i.tipo] || TIPO_INC.outro;
  const grave = i.tipo === 'acidente' || i.tipo === 'fechada' || i.atraso_min >= 10;
  const curto = (s) => String(s || '').split(' / ')[0].replace(/^Acesso à /, '');
  const de = curto(i.de), para = curto(i.para);
  const onde = [i.vias?.length ? i.vias.join(' / ') : '', de && para && de !== para ? `${de} → ${para}` : de].filter(Boolean).join(' · ');
  const tag = i.atraso_min >= 1 ? `+${i.atraso_min} min` : i.km >= 0.1 ? `${num(i.km)} km` : '';
  return `<div class="trecho"><span class="q">${ic(icone, '', `color:var(--a-${grave ? 'alta' : 'media'})`)}</span><div><b>${t(rot)}</b><small>${esc(onde)}${i.inicio ? ` · ${t('desde')} ${hora(i.inicio)}` : ''}</small></div>${tag ? `<span class="tag ${grave ? 'bad' : 'mid'}">${tag}</span>` : ''}</div>`;
}

function linhaRota(r, sentido) {
  const extra = r.usual_min != null ? r.min - r.usual_min : r.atraso_min;
  const [cls, rot] = extra >= 10 ? ['bad', `+${extra} min`] : extra >= 4 ? ['mid', `+${extra} min`] : ['ok', t('Normal')];
  const trajeto = sentido === 'volta' ? `${tn(r.nome)} → Centro` : `Centro → ${tn(r.nome)}`;
  return `<div class="trecho r4"><span class="q">${ic('rota')}</span><div><b>${esc(trajeto)}</b><small>${num(r.km)} km${r.usual_min != null ? ` · ${t('habitual')} ${r.usual_min} min` : ''}</small></div><span class="rota-min"><b>${r.min}</b> min</span><span class="tag ${cls}">${rot}</span></div>`;
}

export const transito = {
  render(ctx) {
    const modo = ctx.ui.modo || 'mapa';
    const e = ctx.estado, tr = e?.transito?.trechos || [];
    const inc = e?.transito?.incidentes || [];
    const ro = e?.rotas;
    const r = resumoTransito(e);
    const [cls] = TAG_TRANSITO[r.geral] || TAG_TRANSITO.livre;
    const lido = e?.transito?.lido_em;
    const sit = `<div class="sit vidro">${ic('carro')}<div><b>${t('Situación actual')}</b><small>${r.texto}${inc.length ? ` ${t('{n} incidentes en la región.', { n: inc.length })}` : ''}</small></div><span class="tag ${cls}">${r.titulo}</span></div>`;
    let corpo;
    if (modo === 'mapa') corpo = `<div class="mapa-m alto">${mapaVivo({ modo: 'transito', vista: 'transito', interativo: true, extra: sit })}</div>`;
    else if (modo === 'trechos') {
      const grupos = GRUPOS.map(([g, nome]) => [nome, tr.filter((x) => x.regiao === g).sort((a, b) => b.atraso_min - a.atraso_min)]).filter(([, l]) => l.length);
      corpo = `${sit.replace('sit vidro', 'sit vidro solto')}${tr.length ? grupos.map(([nome, l]) => `<h2 class="sub-t">${t(nome)}</h2><div class="card-lista vidro">${l.map(linhaTrecho).join('')}</div>`).join('') : `<div class="card-lista vidro">${vazio(t('Sin datos de tránsito por ahora.'))}</div>`}`;
    } else if (modo === 'incidentes') {
      corpo = `<p class="nota-m">${t('Accidentes, obras, vías cerradas y embotellamientos entre Palhoça y Gob. Celso Ramos, informados por TomTom.')}</p>
        <div class="card-lista vidro">${inc.length ? inc.map(linhaIncidente).join('') : vazio(e?.transito?.incidentes_erro ? t('No pudimos leer los incidentes ahora.') : t('Sin incidentes importantes ahora.'))}</div>`;
    } else {
      const lista = ro?.rotas || [];
      corpo = `<p class="nota-m">${ro?.sentido === 'volta' ? t('Vuelta al Centro: tiempo en auto con el tránsito de ahora, comparado con lo habitual para esta hora.') : t('Saliendo del Centro: tiempo en auto con el tránsito de ahora, comparado con lo habitual para esta hora.')}</p>
        <div class="card-lista vidro">${lista.length ? lista.map((x) => linhaRota(x, ro.sentido)).join('') : vazio(t('Los tiempos de viaje se calculan de 6h a 23h.'))}</div>
        ${ro?.lido_em ? `<p class="rodape-m">${t('Calculado a las {h}.', { h: hora(ro.lido_em) })}</p>` : ''}`;
    }
    return `${cab(t('Tránsito y tramos'))}
      ${seg('modo', [['mapa', t('Mapa')], ['trechos', t('Tramos')], ['incidentes', t('Incidentes')], ['tempos', t('Tiempos')]], modo)}
      ${corpo}
      <p class="rodape-m">${t('Datos de TomTom')}${lido ? ` · ${hora(lido)}` : ''}. ${t('El color muestra la velocidad comparada con la vía libre.')}</p>${seloDado(e, 'baixo')}`;
  },
};
