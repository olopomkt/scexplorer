// Trânsito: rodovias (BR/SC), avenidas das cidades e acessos às praias de Florianópolis, São José, Palhoça, Biguaçu
// e Gob. Celso Ramos (TomTom), com filtro por cidade, mapa, incidentes e tempo de viagem a partir do Centro.
import { t, tn, tx, hora, horaData, num } from '../i18n.js';
import { ic, cab, seg, chips, esc, TAG_TRANSITO } from '../ui.js';
import { mapaVivo } from '../mapa.js';
import { seloDado, resumoTransito, linhaTrecho, vazio } from './comum.js';
import { vias, CIDADES, grupoVia, ordenarVias, ruim, filtrarVias, VELHO_MIN } from '../motor/vias.js';
import { ALTERNATIVAS_GCR, COMPARA_GCR } from '../conteudo/vias-gcr.js';

// "Vías alternativas" de Gob. Celso Ramos (09/12/2026, pedido do dono): a comparação AO VIVO Contorno × BR-101 urbana
// (dois corredores com o mesmo início e fim, lidos na mesma rodada) e as alternativas com fonte (src/conteudo/vias-gcr.js).
function blocoAlternativas(e) {
  const vs = e?.corredores?.vias || [];
  const [c, u] = COMPARA_GCR.map((id) => vs.find((v) => v.id === id));
  const fresco = (v) => v && v.min != null && (!v.lido_em || Date.now() - Date.parse(v.lido_em) <= VELHO_MIN * 6e4);
  const juntos = c && u && (!c.lido_em || !u.lido_em || Math.abs(Date.parse(c.lido_em) - Date.parse(u.lido_em)) <= 15 * 6e4);
  let comp = '';
  if (fresco(c) && fresco(u) && juntos) {
    const dif = u.min - c.min;
    const [cls, rot] = dif >= 3 ? ['ok', t('Hoy conviene el Contorno')] : dif <= -3 ? ['ok', t('Hoy conviene la BR-101')] : ['inf', t('Tiempos parecidos')];
    comp = `<div class="alt-l alt-comp"><span class="q">${ic('relogio')}</span><div><b>${t('Desde Palhoça hasta Gob. Celso Ramos, ahora')}</b>
      <span class="alt-r">${t('Contorno Viário')}: <strong>${c.min} min</strong> · ${num(c.km)} km</span><span class="alt-r">${t('BR-101 por São José')}: <strong>${u.min} min</strong> · ${num(u.km)} km</span>
      <span class="tag ${cls}">${rot}</span>${c.lido_em ? `<small>${t('Datos de TomTom')} · ${t('Calculado a las {h}.', { h: hora(c.lido_em) })}</small>` : ''}</div></div>`;
  }
  const lista = ALTERNATIVAS_GCR.map((a) => `<div class="alt-l"><span class="q">${ic(a.ic || 'carro')}</span><div><b>${esc(tx(a.titulo))}</b><small>${esc(tx(a.texto))}</small>
    <span class="alt-f">${a.fontes.map((f, i) => `<a href="${esc(f)}" target="_blank" rel="noopener">${t('Fuente')}${a.fontes.length > 1 ? ` ${i + 1}` : ''} ${ic('externo')}</a>`).join(' ')}</span></div></div>`).join('');
  return `<h2 class="sec-t">${ic('rota')}${t('Vías alternativas')}</h2><div class="card-lista vidro alt-gcr">${comp}${lista}</div>`;
}

// "Vías alternativas" do litoral norte (24/12/2026, pedido do dono): soma dos corredores de cada caminho, ao vivo.
// Os dois caminhos não começam no mesmo ponto exato (diferença de ~1,5 km): a dica só aparece com folga de 5 min.
const CAMINHOS_NORTE = [
  { tit: ['Desde Tijucas hasta Perequê, ahora', 'Desde Perequê hasta Tijucas, ahora'],
    a: ['BR-101 y SC-412', ['pb-br101', 'pb-sc412'], ['pb-sc412v', 'pb-br101v']], b: ['Por Santa Luzia', ['tij-santaluzia', 'pb-neoli'], ['pb-neoli', 'tij-santaluzia']] },
  { tit: ['Desde la BR-101 hasta Perequê, ahora'],
    a: ['SC-412', ['pb-sc412']], b: ['Av. Pedro da Téia / Colombo Machado Salles', ['pb-pedroteia']] },
];
function blocoAlternativasNorte(e) {
  const vs = e?.corredores?.vias || [];
  const volta = vs.find((v) => v.id === 'pb-neoli')?.sentido === 'volta';
  const soma = (ids) => {
    const l = ids.map((id) => vs.find((v) => v.id === id));
    if (l.some((v) => !v || v.min == null || (v.lido_em && Date.now() - Date.parse(v.lido_em) > VELHO_MIN * 6e4))) return null;
    return { min: l.reduce((s, v) => s + v.min, 0), km: l.reduce((s, v) => s + v.km, 0), em: l.map((v) => v.lido_em).filter(Boolean).sort()[0] };
  };
  const blocos = CAMINHOS_NORTE.map(({ tit, a, b }) => {
    const k = volta && tit[1] ? 1 : 0;
    const x = soma(a[k + 1]), y = soma(b[k + 1]);
    if (!x || !y) return '';
    const dif = x.min - y.min;
    const [cls, rot] = dif >= 5 ? ['ok', t('Ahora conviene: {v}', { v: tn(b[0]) })] : dif <= -5 ? ['ok', t('Ahora conviene: {v}', { v: tn(a[0]) })] : ['inf', t('Tiempos parecidos')];
    const em = [x.em, y.em].filter(Boolean).sort()[0];
    return `<div class="alt-l alt-comp"><span class="q">${ic('relogio')}</span><div><b>${t(tit[k])}</b>
      <span class="alt-r">${esc(tn(a[0]))}: <strong>${x.min} min</strong> · ${num(x.km)} km</span><span class="alt-r">${esc(tn(b[0]))}: <strong>${y.min} min</strong> · ${num(y.km)} km</span>
      <span class="tag ${cls}">${rot}</span>${em ? `<small>${t('Datos de TomTom')} · ${t('Calculado a las {h}.', { h: hora(em) })}</small>` : ''}</div></div>`;
  }).join('');
  return blocos ? `<h2 class="sec-t">${ic('rota')}${t('Vías alternativas')}</h2><div class="card-lista vidro alt-gcr">${blocos}</div>` : '';
}

export const TIPO_INC = {
  acidente: ['Accidente', 'alerta'], congestionamento: ['Embotellamiento', 'carro'], fechada: ['Vía cerrada', 'x'], obras: ['Obras', 'alerta'],
  faixa: ['Carril cerrado', 'alerta'], alagamento: ['Calle inundada', 'gota'], perigo: ['Condición peligrosa', 'alerta'], quebrado: ['Vehículo detenido', 'carro'], outro: ['Incidente', 'info'],
};
const GRUPOS = [['rodovia', 'Rutas (BR y SC)', 'carro'], ['avenida', 'Avenidas y calles principales', 'predio'], ['praia', 'Caminos a las playas', 'guarda']];
export const FILTROS = [['todas', 'Todo'], ['centro', 'Centro y Continente'], ...CIDADES, ['praias', 'Camino a las playas']];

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
    // ?modo=incidentes vem do botão da notificação de trânsito (src/dados/avisos-regras.js rotaTransito)
    const modoUrl = ctx.query.get('modo');
    const modo = ctx.ui.modo || (['mapa', 'vias', 'incidentes', 'tempos'].includes(modoUrl) ? modoUrl : 'mapa');
    const cid = ctx.ui.cid || ctx.query.get('cidade') || 'todas';
    const e = ctx.estado;
    const lista = filtrarVias(vias(e), cid);
    const inc = e?.transito?.incidentes || [];
    const ro = e?.rotas;
    const r = resumoTransito(e);
    const ruins = ordenarVias(lista.filter(ruim));
    // com cidade escolhida, a etiqueta e o texto olham só as vias dela
    const medios = lista.filter((x) => x.estado === 'moderado');
    const geral = cid === 'todas' ? r.geral : ruins.length ? 'pesado' : medios.length ? 'moderado' : 'livre';
    const titulo = cid === 'todas' ? r.titulo : t({ livre: 'Flujo libre', moderado: 'Flujo moderado', pesado: 'Flujo lento' }[geral]);
    const [cls] = TAG_TRANSITO[geral] || TAG_TRANSITO.livre;
    // dado mais velho em uso (por seção, não o "atualizado" geral): acima de 60 min avisa no topo (auditoria P0-2)
    const usados = lista.map((v) => v.lido_em || e?.transito?.lido_em).filter(Boolean).map(Date.parse);
    const lido = usados.length ? new Date(Math.min(...usados)).toISOString() : e?.transito?.lido_em;
    const velho = lido && Date.now() - Date.parse(lido) > 60 * 6e4;
    const aviso = velho ? `<p class="selo-velho" role="status">${ic('relogio')}${t('Datos de tránsito de {h}: pueden no reflejar el momento.', { h: horaData(lido) })}</p>` : '';
    const lentosCid = [...ruins, ...ordenarVias(medios)].map((x) => tn(x.via));
    const resumoCid = cid === 'todas' ? r.texto : lentosCid.length ? t('Más lento en: {v}.', { v: [...new Set(lentosCid)].slice(0, 3).join(', ') }) : t('Todo fluye en esta zona.');
    const sit = `${aviso}<div class="sit vidro">${ic('carro')}<div><b>${t(velho ? 'Última lectura' : 'Situación actual')}</b><small>${resumoCid}${cid === 'todas' && inc.length ? ` ${t('{n} incidentes en la región.', { n: inc.length })}` : ''}</small></div><span class="tag ${cls}">${titulo}</span></div>`;
    let corpo;
    if (modo === 'mapa') {
      corpo = `<div class="mapa-m alto tr">${mapaVivo({ modo: 'transito', vista: cid === 'todas' ? 'transito' : `t:${cid}`, interativo: true, extra: `${sit}<div class="legenda-mapa vidro"><span><i class="baixa"></i>${t('Libre')}</span><span><i class="media"></i>${t('Moderado')}</span><span><i class="alta"></i>${t('Lento')}</span></div>` })}</div>`;
    } else if (modo === 'vias') {
      const grupos = GRUPOS.map(([g, nome, i]) => [nome, i, ordenarVias(lista.filter((v) => grupoVia(v) === g))]).filter(([, , l]) => l.length);
      corpo = `${sit.replace('sit vidro', 'sit vidro solto')}${lista.length ? grupos.map(([nome, i, l]) => `<h2 class="sec-t">${ic(i)}${t(nome)}<span class="cont-t">${l.length}</span></h2><div class="card-lista vidro">${l.map(linhaTrecho).join('')}</div>`).join('') : `<div class="card-lista vidro">${vazio(t('Sin datos de tránsito por ahora.'))}</div>`}
        <p class="nota-m">${ic('info')}${t('Rutas y avenidas: tiempo para recorrer la vía ahora, comparado con la vía libre. Los caminos a las playas se miden hacia la playa a la mañana y de vuelta desde las 15h.')}</p>`;
    } else if (modo === 'incidentes') {
      corpo = `<p class="nota-m">${t('Accidentes, obras, vías cerradas y embotellamientos entre Palhoça y Bombinhas, informados por TomTom.')}</p>
        <div class="card-lista vidro">${inc.length ? inc.map(linhaIncidente).join('') : vazio(e?.transito?.incidentes_erro ? t('No pudimos leer los incidentes ahora.') : t('Sin incidentes importantes ahora.'))}</div>`;
    } else {
      const l = ro?.rotas || [];
      corpo = `<p class="nota-m">${ro?.sentido === 'volta' ? t('Vuelta al Centro: tiempo en auto con el tránsito de ahora, comparado con lo habitual para esta hora.') : t('Saliendo del Centro: tiempo en auto con el tránsito de ahora, comparado con lo habitual para esta hora.')}</p>
        <div class="card-lista vidro">${l.length ? l.map((x) => linhaRota(x, ro.sentido)).join('') : vazio(t('Los tiempos de viaje se calculan de 6h a 23h.'))}</div>
        ${ro?.lido_em ? `<p class="rodape-m">${t('Calculado a las {h}.', { h: hora(ro.lido_em) })}</p>` : ''}`;
    }
    return `${cab(t('Tránsito y tramos'))}
      <div class="filtro-cid" role="group" aria-label="${t('Ciudad')}">${chips('cid', FILTROS.map(([k, n]) => [k, t(n)]), cid)}</div>
      ${seg('modo', [['mapa', t('Mapa')], ['vias', t('Vías')], ['incidentes', t('Incidentes')], ['tempos', t('Tiempos')]], modo)}
      ${corpo}
      ${cid === 'gcr' && modo !== 'incidentes' ? blocoAlternativas(e) : ['tijucas', 'portobelo', 'bombinhas'].includes(cid) && modo !== 'incidentes' ? blocoAlternativasNorte(e) : ''}
      <p class="rodape-m">${t('Datos de TomTom')}${lido ? ` · ${horaData(lido)}` : ''}. ${t('El color muestra la velocidad comparada con la vía libre.')}</p>${seloDado(e, 'baixo')}`;
  },
};
