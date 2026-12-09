// Roteiros por perfil (família, casal, sozinho, amigos), estilo, dias e carro, com várias opções; e o Día de lluvia.
// O motor (motor/roteiro.js) usa a previsão hora a hora, o vento e o mar do estado; cada parada pode trazer alertas
// (ponte no pico, vento de frente, chegar cedo, trilha, travessia de rio) e um plano B coberto.
import { t, tx, hora, diaSemana, partesSP, num } from '../i18n.js';
import { prefs, salvarEscolha } from '../prefs.js';
import { ic, img, link, esc, cab, chips } from '../ui.js';
import { montarRoteiro, montarViagem, ESTILOS, cobertosPerto } from '../motor/roteiro.js';
import { CATALOGO, CAT, CATS_COMER, CATS_NOITE, ZONAS } from '../conteudo/catalogo.js';
import { lotacaoAgora } from '../motor/lotacao.js';
import { PERFIS } from './agora.js';
import { optsPerfil, estiloSugerido } from '../motor/perfil.js';
import { CENTRO_ZONA, distRota, vePorDoSol, estiaAs } from '../motor/geo.js';

// rótulos por função (e não em mapa) para o conferidor de traduções enxergar cada texto traduzido
const momento = (m) => ({ manha: t('Mañana|período'), almoco: t('Almuerzo'), tarde: t('Tarde'), fimtarde: t('Fin de tarde'), por: t('Atardecer'), porjanta: t('Atardecer y cena'), noite: t('Noche') }[m] || '');
const alerta = (a) => ({
  ponte: t('Cruzás el puente en hora pico: salí antes o esperá a que afloje.'),
  vento: t('Viento de frente en esta playa: puede haber mar picado y arena volando.'),
  cedo: t('Fin de semana: llegá temprano, se llena desde media mañana.'),
  trilha: t('Sendero: calzado cerrado, agua y volvé con luz de día.'),
  rio: t('Hay que cruzar el río: mirá la marea y la correntada antes.'),
}[a] || '');
const destino = (l) => (l.tipo === 'praia' ? `/playa/${l.id}` : `/lugar/${l.id}`);
const comoChegar = (l) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.nome}, ${l.bairro ? `${l.bairro}, ` : ''}${l.cidade || 'Florianópolis'}, SC`)}`;

function linhaTempo(r) {
  return `<ol class="linha-t">${r.paradas.map((p) => p.vazio
    ? `<li><time>${hora(p.hora)}</time><i></i><span><b>${momento(p.momento)}</b><small>${t('Libre: elegí algo cerca.')}</small></span></li>`
    : `<li><time>${hora(p.hora)}</time><i></i><span>${link(destino(p.lugar), `<b>${esc(p.lugar.nome)}</b>`)}<small>${momento(p.momento)} · ${esc(tx(CAT[p.lugar.cat]) || '')}${p.lugar.bairro ? ` · ${esc(p.lugar.bairro)}` : ''} · ${esc(tx(p.lugar.txt))}${p.km ? ` · ${p.km} km` : ''}</small>${(p.alertas || []).map((a) => `<small class="rt-alerta">${ic('alerta')}${alerta(a)}</small>`).join('')}${p.planoB ? `<small class="rt-b">${ic('chuva')}${t('Si llueve:')} ${link(destino(p.planoB), esc(p.planoB.nome))}</small>` : ''}</span><a href="${comoChegar(p.lugar)}" target="_blank" rel="noopener" aria-label="${t('Cómo llegar')}">${ic('navegar')}</a></li>`).join('')}</ol>`;
}
// Uma linha de contexto do tempo acima da linha do tempo (vento forte, chance média de chuva, a chuva afloja).
function notaTempo(r) {
  const n = [];
  if (r.talvezChuva) n.push(t('Puede llover: cada parada al aire libre tiene un plan B bajo techo.'));
  if (r.vento?.kmh >= 18 && r.vento.grau != null) n.push(t('Día de viento ({n} km/h): elegimos playas protegidas de él.', { n: r.vento.kmh }));
  if (r.chuva && r.estia != null) n.push(t('Según el pronóstico, la lluvia afloja a eso de las {h}.', { h: hora(`${String(r.estia).padStart(2, '0')}:00`) }));
  return n.length ? `<p class="rt-nota">${ic('info')}<span>${n.join(' ')}</span></p>` : '';
}
const idsDe = (r) => r.paradas.filter((p) => !p.vazio).map((p) => p.lugar.id).join(',');
const acoes = (r, titulo) => `<div class="r-acoes"><button type="button" class="btn-sec" data-meu-dia-varios="${idsDe(r)}">${ic('mais')}${t('Guardar en mi día')}</button><button type="button" class="btn-sec" data-compartilhar="/explorar?aba=itinerarios" data-titulo="${esc(titulo)}" data-texto="${esc(r.paradas.filter((p) => !p.vazio).map((p) => `${hora(p.hora)} ${p.lugar.nome}`).join(' · '))}">${ic('externo')}${t('Compartir')}</button></div>`;

// Filtro em lista suspensa (select nativo: teclado, leitor de tela e roda do celular de graça), com rótulo visível.
export const filtro = (nome, rotulo, opcoes, atual) => `<label class="r-filtro"><span>${rotulo}</span><span class="r-sel">
  <select data-filtro="${nome}">${opcoes.map(([v, r]) => `<option value="${esc(v)}"${v === atual ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>${ic('seta')}</span></label>`;
// Troca no filtro: guarda na tela (e no perfil, quando é perfil/carro) e redesenha.
export function ligarFiltros(raiz, ctx) {
  raiz.querySelectorAll('select[data-filtro]').forEach((s) => s.addEventListener('change', () => {
    ctx.ui[s.dataset.filtro] = s.value;
    salvarEscolha(s.dataset.filtro, s.value);
    s.dispatchEvent(new CustomEvent('sce-render', { bubbles: true }));
  }));
}

export const roteiros = {
  depois: ligarFiltros,
  render(ctx) {
    const c = ctx.estado?.clima || {};
    const dias = (c.dias || []).slice(0, 5);
    const perfil = ctx.ui.perfil || prefs.perfil || 'todos';
    const estilo = ctx.ui.estilo || estiloSugerido();
    const nDias = +(ctx.ui.ndias || 1);
    const carro = (ctx.ui.carro || prefs.carro || 'sim') === 'sim';
    const opc = +(ctx.ui.opc || 0);
    const pf = perfil === 'todos' ? null : perfil;
    const { ritmo, gostos, horario, base, pequenos } = optsPerfil();
    const extra = { ritmo, gostos, horario, base, pequenos, estado: ctx.estado };
    // Passo a passo curto + filtros em lista suspensa. As opções A, B e C (chips 'opc') seguem como sempre foram.
    const topo = `<ol class="r-passos">
        <li>${t('Elegí quién viaja y el estilo del paseo.')}</li>
        <li>${t('Decí cuántos días tenés y si vas con auto.')}</li>
        <li>${t('Compará las opciones A, B y C y guardá la que más te guste en Mi día.')}</li>
      </ol>
      <div class="r-filtros">
        ${filtro('perfil', t('Quién viaja'), PERFIS.map(([v, r]) => [v, t(r)]), perfil)}
        ${filtro('estilo', t('Estilo'), Object.entries(ESTILOS).map(([k, v]) => [k, tx(v)]), estilo)}
        ${filtro('ndias', t('Días'), [['1', t('1 día')], ['2', t('{n} días', { n: 2 })], ['3', t('{n} días', { n: 3 })], ['5', t('{n} días', { n: 5 })]], String(nDias))}
        ${filtro('carro', t('Transporte'), [['sim', t('Con auto')], ['nao', t('Sin auto')]], carro ? 'sim' : 'nao')}
      </div>
      ${chips('opc', [['0', t('Opción {x}', { x: 'A' })], ['1', t('Opción {x}', { x: 'B' })], ['2', t('Opción {x}', { x: 'C' })]], String(opc))}`;
    let corpo;
    if (nDias === 1) {
      const di = Math.min(+(ctx.ui.dia ?? 0), Math.max(0, dias.length - 1));
      const dia = dias[di];
      const por = dia?.por || (di === 0 ? c.astro?.por : c.astro?.amanha?.por || c.astro?.por);
      const r = montarRoteiro({ ...extra, dia, estilo, por, perfil: pf, carro, variante: opc * 7 + di });
      const ocup = lotacaoAgora(ctx.estado);
      const media = Math.round(ocup.reduce((s, p) => s + p.valor, 0) / ocup.length);
      const titulo = r.chuva ? t('Floripa bajo techo') : t('{e} de Floripa', { e: tx(ESTILOS[estilo]) });
      corpo = `<div class="dias">${dias.slice(0, 3).map((d, i) => `<button type="button" data-chip="dia" data-v="${i}" class="${i === di ? 'on' : ''}" aria-pressed="${i === di}">${i === 0 ? t('Hoy') : i === 1 ? t('Mañana') : esc(diaSemana(d.data))}<small>${d.max}° · ${d.prob}%</small></button>`).join('')}</div>
        <article class="rcard vidro">
          <div class="ft foto escuro-fixo">${img(r.chuva ? 'beiraNoite' : 'ensPor')}<span class="sug">${r.chuva ? t('Plan con lluvia') : t('Sugerido para hoy')}</span><h2>${titulo}</h2>
            <div class="meta-r"><span>${t('1 día')}</span>${di === 0 && media > 0 ? `<span>${t('Ocupación media')}: ${media}%</span>` : ''}${por ? `<span>${t('Atardecer')} ${hora(por)}</span>` : ''}</div></div>
          ${notaTempo(r)}${linhaTempo(r)}${acoes(r, titulo)}
        </article>`;
    } else {
      const v = montarViagem({ ...extra, nDias, dias, astro: c.astro || {}, estilo, perfil: pf, carro, variante: opc });
      corpo = v.map((r, i) => {
        const nome = tx(ZONAS[r.zona]) || '';
        const titulo = t('Día {n} · {z}', { n: i + 1, z: nome });
        return `<article class="rcard vidro"><div class="cab-r"><b>${esc(titulo)}</b><small>${r.dia ? `${i === 0 ? t('Hoy') : i === 1 ? t('Mañana') : esc(diaSemana(r.dia.data))} · ${r.dia.max}° · ${r.dia.prob}%` : t('sin pronóstico todavía')}${r.chuva ? ` · ${t('Plan con lluvia')}` : ''}</small></div>${notaTempo(r)}${linhaTempo(r)}${acoes(r, titulo)}</article>`;
      }).join('');
    }
    return `${cab(t('Itinerarios'))}${topo}${corpo}
      <p class="rodape-m">${t('Armado por reglas con el pronóstico, el viento, tu perfil y el camino entre paradas, sin IA: el atardecer va donde el sol cae sobre el agua y evitamos cruzar el puente en hora pico. Confirmá horarios antes de ir.')}</p>`;
  },
};

// ---------- Día de lluvia: um plano próprio, por zona e perfil ----------
// tipos do que fazer sob teto (o filtro da lista "Bajo techo cerca")
const TIPO_CHUVA = (l) => (['museu', 'cultura'].includes(l.cat) ? 'cultura' : l.cat === 'compras' ? 'compras'
  : [...CATS_COMER, ...CATS_NOITE, 'gastronomia'].includes(l.cat) ? 'comer' : 'diversao');
const ZONAS_CHUVA = ['centro', 'norte', 'leste', 'sul', 'continente', 'palhoca', 'gcr'];

export const chuva = {
  classe: 'sem-topo',
  depois: ligarFiltros,
  render(ctx) {
    const c = ctx.estado?.clima || {};
    const o = optsPerfil();
    const zona = ZONAS_CHUVA.includes(ctx.ui.llzona) ? ctx.ui.llzona : ZONAS_CHUVA.includes(o.base) ? o.base : 'centro';
    const perfil = ctx.ui.perfil || prefs.perfil || 'todos';
    const pf = perfil === 'todos' ? null : perfil;
    const tipo = ctx.ui.lltipo || 'todo';
    const dia = c.dias?.[0];
    const r = montarRoteiro({ dia, por: c.astro?.por, chuvaForcada: true, perfil: pf, zona, base: zona, carro: o.carro || ['continente', 'palhoca', 'gcr'].includes(zona),
      pequenos: o.pequenos, horario: o.horario, gostos: o.gostos, ritmo: o.ritmo, estado: ctx.estado });
    const prob = c.chuva_prob_6h ?? 0;
    const estia = estiaAs(ctx.estado, dia, partesSP().h);
    const centro = CENTRO_ZONA[zona];
    // lista coberta perto da zona, filtrada pelo tipo (e "para chicos" pelo perfil família)
    const todos = cobertosPerto({ zona, perfil: pf, limite: 80 });
    const tipos = [['todo', t('Todo')], ['cultura', t('Museos y cultura')], ['compras', t('Shoppings y cine')], ['comer', t('Comer y cervecerías')], ['diversao', t('Para divertirse')], ['chicos', t('Para chicos')]]
      .filter(([k]) => k === 'todo' || todos.some(({ l }) => (k === 'chicos' ? l.criancas : TIPO_CHUVA(l) === k)));
    const lista = todos.filter(({ l }) => tipo === 'todo' || (tipo === 'chicos' ? l.criancas : TIPO_CHUVA(l) === tipo)).slice(0, 10);
    // se a chuva parar: passeio curto ao ar livre perto (sem trilha nem praia) e o melhor pôr do sol perto
    const ar = CATALOGO.filter((l) => !l.grupos.includes('escapada') && !l.chuva && ['mirante', 'passeio', 'parque', 'cultura'].includes(l.cat) && l.acesso !== 'barco' && l.acesso !== 'trilha')
      .map((l) => ({ l, d: distRota(centro, l) })).sort((a, b) => a.d - b.d).slice(0, 3);
    const por = CATALOGO.filter((l) => vePorDoSol(l) && l.tipo !== 'praia' && !l.grupos.includes('escapada') && !ar.some((x) => x.l.id === l.id))
      .map((l) => ({ l, d: distRota(centro, l) })).sort((a, b) => a.d - b.d)[0];
    const item = ({ l, d }) => link(destino(l), `${ic(CAT[l.cat]?.ic || 'loja')}<span><b>${esc(l.nome)}</b><small>${esc(tx(CAT[l.cat]))} · ${esc(l.bairro || l.cidade || '')}${d != null ? ` · ${num(d, 0)} km` : ''}</small><small class="ll-pq">${esc(tx(l.txt))}</small></span>${ic('seta', 'seta')}`, 'vidro');
    return `
      <div class="chuva-topo foto escuro-fixo">${img('beiraNoite', 1200)}
        <button type="button" class="btn-c vidro volta-abs" data-voltar aria-label="${t('Volver')}">${ic('voltar')}</button>
        ${ic('chuva')}<h1>${t('Día de lluvia')}</h1><p>${prob >= 50 ? t('Probabilidad de {p}% en las próximas 6 horas.', { p: prob }) : t('Hoy el pronóstico no indica lluvia fuerte. Igual, este es el plan B.')}${estia != null ? ` ${t('Según el pronóstico, la lluvia afloja a eso de las {h}.', { h: hora(`${String(estia).padStart(2, '0')}:00`) })}` : ''}</p></div>
      <div class="r-filtros">
        ${filtro('llzona', t('¿Dónde estás?'), ZONAS_CHUVA.map((z) => [z, tx(ZONAS[z])]), zona)}
        ${filtro('perfil', t('Quién viaja'), PERFIS.map(([v, rr]) => [v, t(rr)]), perfil)}
      </div>
      <h2 class="ll-tit">${t('Itinerario bajo techo')}</h2>
      <article class="rcard vidro"><div class="cab-r"><b>${esc(tx(ZONAS[zona]))}</b><small>${t('para hoy')} · ${t('Todo bajo techo, cerca uno del otro.')}</small></div>${linhaTempo(r)}${acoes(r, t('Día de lluvia'))}</article>
      <h2 class="ll-tit">${t('Bajo techo cerca')}</h2>
      ${chips('lltipo', tipos, tipo)}
      <div class="opc ll-lista">${lista.length ? lista.map(item).join('') : `<p class="nota-m">${t('Nada bajo techo en esta zona todavía. Probá con Centro o Continente.')}</p>`}</div>
      <h2 class="ll-tit">${t('Si para de llover')}</h2>
      <div class="opc ll-lista">${ar.map(item).join('')}${por ? item(por).replace('<small class="ll-pq">', `<small class="ll-pq">${t('Si el cielo abre a la tarde, el atardecer acá:')} `) : ''}</div>
      <ul class="ll-ojo vidro">
        <li>${ic('alerta')}${t('Senderos: esperá un día. Barro y piedras mojadas resbalan.')}</li>
        <li>${ic('gota')}${t('Después de lluvia fuerte, el mar cerca de ríos y desagües puede quedar impropio para baño uno o dos días: mirá la balneabilidad de la playa en el app.')}</li>
        <li>${ic('carro')}${t('Con lluvia todos van al shopping: el tránsito se pone lento cerca de ellos. Mejor ir temprano o a la noche.')}</li>
        <li>${ic('calendario')}${t('Domingo y feriado, las tiendas de los shoppings abren a las 14 h (el patio de comidas, antes). Cada museo cierra un día distinto: mirá antes de ir.')}</li>
      </ul>
      <p class="rodape-m">${t('Horarios de apertura: confirmá en el lugar antes de ir.')}</p>`;
  },
};
export { partesSP, link };
