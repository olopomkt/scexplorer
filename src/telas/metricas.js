// Telas das métricas: "Sobre vos" (/mis-datos: país, idade e gênero, opcionais), a pesquisa de fim de viagem
// (/encuesta) e os cartões que levam até elas (Perfil, Início e a tela do passe vencido). Nada bloqueia o app.
import { t, LANG } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, esc, link, cab } from '../ui.js';
import { alerta, ligarForm, irPara } from './form.js';
import { conta, contaDisponivel, ehAdmin } from '../dados/conta.js';
import { PRAIAS } from '../conteudo/lugares.js';
import {
  metricas, PAISES, GENEROS, AJUDA, CIDADES, perfilRespondido, carregarMetricas, salvarPerfil, apagarPerfil,
  salvarPesquisa, faltaNaPesquisa, conviteDoInicio, pesquisaAberta,
} from '../dados/metricas.js';

const ROT_GENERO = { homem: 'Hombre', mulher: 'Mujer', outro: 'Otro', nao_dizer: 'Prefiero no decir' };
const ROT_AJUDA = { nada: 'Nada', pouco: 'Poco', normal: 'Normal', muito: 'Mucho' };
const FINALIDADE = 'Opcional. Lo usamos solo para estadísticas del SC Explorer (de dónde vienen y qué edad tienen nuestros viajeros). Nunca se muestra ni se vende, y podés borrarlo cuando quieras.';
const CIDADE_PRAIA = { norte: 'Florianópolis', leste: 'Florianópolis', sul: 'Florianópolis', centro: 'Florianópolis', continente: 'Florianópolis', palhoca: 'Palhoça', gcr: 'Gov. Celso Ramos', tijucas: 'Tijucas', portobelo: 'Porto Belo', bombinhas: 'Bombinhas' }; // continente = Coqueiros, Itaguaçu, Bom Abrigo (Florianópolis continental)
const ESTRELA = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.2 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';

export function nomePais(cod) {
  if (!cod) return '';
  if (cod === 'OUTRO') return t('Otro país');
  try { return new Intl.DisplayNames([LANG[prefs.idioma]], { type: 'region' }).of(cod) || cod; } catch { return cod; }
}
const redesenhar = () => document.getElementById('tela')?.dispatchEvent(new CustomEvent('sce-render', { bubbles: true }));
const usavel = () => contaDisponivel() && !!conta.usuario && !metricas.indisponivel;

// ───────────── cartões ─────────────
/** Bloco do Perfil: respostas de "Sobre vos" e, na hora certa, a pesquisa de fim de viagem. */
export function blocoMetricas() {
  if (!usavel()) return '';
  carregarMetricas();
  const p = metricas.perfil;
  const corpo = !metricas.pronto
    ? `<div class="pv-card vidro carregando mini">${ic('atualizar')}</div>`
    : perfilRespondido()
      ? `<div class="pv-card vidro"><dl class="pv-res">
          <div><dt>${ic('globo')}${t('País')}</dt><dd>${esc(nomePais(p.pais) || t('Prefiero no decir'))}</dd></div>
          <div><dt>${ic('calendario')}${t('Edad')}</dt><dd>${p.idade == null ? esc(t('Prefiero no decir')) : esc(String(p.idade))}</dd></div>
          <div><dt>${ic('pessoa')}${t('Género')}</dt><dd>${esc(t(ROT_GENERO[p.genero] || 'Prefiero no decir'))}</dd></div></dl>
          ${link('/mis-datos', `${ic('atualizar')}${t('Editar')}`, 'btn-sec')}</div>`
      : `<div class="pv-card vidro destaque"><b>${t('Contanos un poco de vos')}</b><p>${t('Tres preguntas opcionales: país, edad y género. Solo para estadísticas.')}</p>${link('/mis-datos', `${t('Responder')}${ic('seta')}`, 'btn-pri')}</div>`;
  return `<div class="pf-g"><h2>${t('Sobre vos')}</h2>${corpo}<p class="pf-nota">${t('Opcional y guardado en tu cuenta (no solo en este celular). Solo para estadísticas.')}</p>${cartaoPesquisa({ compacto: true })}</div>`;
}

/** Cartão da pesquisa (Perfil, Início e passe vencido): só no último dia do passe e depois do fim, até responder. */
export function cartaoPesquisa({ compacto = false, adiavel = false } = {}) {
  if (!usavel() || !metricas.pronto || !metricas.temporada || ehAdmin()) return '';
  if (metricas.pesquisa) return compacto ? `<div class="mt-feito vidro">${ic('check')}<span>${t('Encuesta de fin de viaje respondida. ¡Gracias!')}</span>${link('/encuesta', t('Ver'), 'btn-ter')}</div>` : '';
  return `<div class="mt-convite vidro destaque">
    ${link('/encuesta', `<span class="mt-ic">${ESTRELA}</span><span><b>${t('¿Cómo estuvo tu viaje?')}</b><small>${t('Siete preguntas, un minuto. Nos ayuda a mejorar para la próxima temporada.')}</small></span>${ic('seta')}`, 'mt-link')}
    ${adiavel ? `<button type="button" class="btn-ter mt-depois" data-adiar-convite="pesquisa">${t('Ahora no')}</button>` : ''}</div>`;
}

/** Convite leve do Início (depois do login): a pesquisa na hora dela; senão, "Sobre vos" se nunca respondeu. */
export function conviteInicio() {
  if (!usavel()) return '';
  carregarMetricas();
  const c = conviteDoInicio();
  if (c === 'pesquisa') return cartaoPesquisa({ adiavel: true });
  if (c === 'perfil') {
    return `<div class="mt-convite vidro">
      ${link('/mis-datos', `<span class="mt-ic">${ic('pessoa')}</span><span><b>${t('Contanos un poco de vos')}</b><small>${t('Tres preguntas opcionales: país, edad y género. Solo para estadísticas.')}</small></span>${ic('seta')}`, 'mt-link')}
      <button type="button" class="btn-ter mt-depois" data-adiar-convite="perfil">${t('Ahora no')}</button></div>`;
  }
  return '';
}

// ───────────── /mis-datos ─────────────
const rascunho = { uid: null, pais: '', idade: '', genero: '' };
export const meusDados = {
  classe: 'sem-abas tela-metricas', semEstado: true, formulario: true, usaConta: true,
  render() {
    if (!usavel()) return `${cab(t('Sobre vos'))}<div class="pf"><div class="pv-card vidro"><p>${t('Esta función todavía no está disponible.')}</p></div></div>`;
    carregarMetricas();
    if (!metricas.pronto) return `${cab(t('Sobre vos'))}<div class="carregando" role="status">${ic('atualizar')}<span>${t('Cargando…')}</span></div>`;
    if (rascunho.uid !== conta.usuario.id) Object.assign(rascunho, { uid: conta.usuario.id, pais: metricas.perfil?.pais || '', idade: metricas.perfil?.idade ?? '', genero: metricas.perfil?.genero || '' });
    const opcoes = [['', t('Prefiero no decir')], ...PAISES.filter((c) => c !== 'OUTRO').map((c) => [c, nomePais(c)]).sort((a, b) => a[1].localeCompare(b[1], LANG[prefs.idioma])), ['OUTRO', t('Otro país')]];
    return `${cab(t('Sobre vos'))}
      <form class="mt-form" data-mt-perfil novalidate>
        <p class="mt-fin">${ic('info')}<span>${t(FINALIDADE)}</span></p>
        <section class="pv-q"><h2><label for="mt-pais">${t('¿De qué país sos?')}</label></h2>
          <div class="ct-input sel">${ic('globo')}<select id="mt-pais" name="mt-pais">${opcoes.map(([v, r]) => `<option value="${v}"${rascunho.pais === v ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></div></section>
        <section class="pv-q"><h2><label for="mt-idade">${t('¿Qué edad tenés?')}</label><small>${t('Dejala vacía si preferís no decir.')}</small></h2>
          <div class="ct-campo" data-campo="mt-idade"><div class="ct-input">${ic('calendario')}<input id="mt-idade" name="mt-idade" type="number" inputmode="numeric" min="0" max="120" step="1" placeholder="${t('Ej.: 34')}" value="${esc(String(rascunho.idade))}" aria-describedby="mt-idade-erro"></div><p class="ct-erro" id="mt-idade-erro" hidden></p></div></section>
        <section class="pv-q"><h2>${t('¿Cuál es tu género?')}</h2>
          <div class="pv-ops dupla" role="radiogroup" aria-label="${t('¿Cuál es tu género?')}">${GENEROS.map((g) => `<button type="button" role="radio" class="pv-op${rascunho.genero === g ? ' on' : ''}" data-mt-genero="${g}" aria-checked="${rascunho.genero === g}"><span>${t(ROT_GENERO[g])}</span>${ic('check', 'pv-ok')}</button>`).join('')}</div></section>
        <div class="mt-acoes">${alerta()}
          <button type="submit" class="btn-pri ct-btn"><span class="ct-btn-t">${t('Guardar')}</span><span class="ct-spin" aria-hidden="true"></span></button>
          ${metricas.perfil ? `<button type="button" class="btn-ter" data-mt-apagar>${t('Borrar mis respuestas')}</button>` : ''}</div>
      </form>`;
  },
  depois(main) {
    const form = main.querySelector('[data-mt-perfil]'); if (!form) return;
    const f = ligarForm(form);
    form.querySelector('#mt-pais').addEventListener('change', (e) => { rascunho.pais = e.target.value; });
    form.querySelector('#mt-idade').addEventListener('input', (e) => { rascunho.idade = e.target.value; });
    form.querySelectorAll('[data-mt-genero]').forEach((b) => b.addEventListener('click', () => {
      rascunho.genero = rascunho.genero === b.dataset.mtGenero ? '' : b.dataset.mtGenero; // tocar de novo desmarca
      form.querySelectorAll('[data-mt-genero]').forEach((x) => { const on = x.dataset.mtGenero === rascunho.genero; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); });
    }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      f.alerta(''); f.ocupado(true);
      const r = await salvarPerfil(rascunho);
      f.ocupado(false);
      if (r.erro) { if (/edad/.test(r.erro)) { f.erroCampo('mt-idade', t(r.erro)); f.focar('mt-idade'); } else f.alerta(t(r.erro)); return; }
      f.alerta(t('Listo, guardamos tus respuestas. ¡Gracias!'), 'ok');
      setTimeout(() => irPara('/perfil'), 900);
    });
    form.querySelector('[data-mt-apagar]')?.addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;
      const r = await apagarPerfil();
      if (r.erro) { f.alerta(t(r.erro)); e.currentTarget.disabled = false; return; }
      Object.assign(rascunho, { pais: '', idade: '', genero: '' });
      f.alerta(t('Listo, borramos tus respuestas.'), 'ok');
      setTimeout(() => irPara('/perfil'), 900);
    });
  },
};

// ───────────── /encuesta ─────────────
const resp = { uid: null, editar: false, busca: '' };
const sem = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function praiasPara(busca) {
  const b = sem(busca).trim();
  const l = b ? PRAIAS.filter((p) => sem(p.nome).includes(b)) : [...PRAIAS].sort((a, c) => (c.pop || 0) - (a.pop || 0));
  return l.slice(0, 8);
}
const opsCidade = (k) => `<div class="pv-ops dupla" role="radiogroup" aria-labelledby="mt-t-${k}">${CIDADES.map(([s, n]) => `<button type="button" role="radio" class="pv-op${resp[k] === s ? ' on' : ''}" data-mt-r="${k}" data-v="${s}" aria-checked="${resp[k] === s}"><span>${esc(n)}</span>${ic('check', 'pv-ok')}</button>`).join('')}</div>`;
const listaPraias = () => praiasPara(resp.busca).map((p) => `<button type="button" role="radio" class="pv-op${resp.melhor_praia === p.id ? ' on' : ''}" data-mt-praia="${p.id}" aria-checked="${resp.melhor_praia === p.id}"><span>${esc(p.nome)}<small>${esc(CIDADE_PRAIA[p.regiao] || '')}</small></span>${ic('check', 'pv-ok')}</button>`).join('')
  || `<p class="mt-vazio">${t('No encontramos esa playa. Probá con otro nombre.')}</p>`;

function perguntas() {
  // o grupo de opções de cada pergunta leva o nome do título (aria-labelledby → mt-t-<chave>) para o leitor de tela
  const q = (n, k, titulo, corpo, extra = '') => `<section class="pv-q mt-q" data-q="${k}"><h2 id="mt-t-${k}"><span class="mt-n">${n}</span>${titulo}${extra}</h2>${corpo}<p class="ct-erro mt-erro" hidden>${t('Elegí una opción.')}</p></section>`;
  return [
    q(1, 'cidade_mais_ficou', t('¿En qué ciudad te quedaste más tiempo?'), opsCidade('cidade_mais_ficou')),
    q(2, 'cidade_mais_gostou', t('¿Qué ciudad te gustó más?'), opsCidade('cidade_mais_gostou')),
    q(3, 'melhor_praia', t('¿Cuál fue la mejor playa?'), `<div class="ct-input">${ic('busca')}<input type="search" data-mt-busca placeholder="${t('Buscá la playa por nombre')}" value="${esc(resp.busca)}" aria-label="${t('Buscá la playa por nombre')}" autocomplete="off"></div>
      ${resp.melhor_praia_nome ? `<p class="mt-escolhida">${ic('check')}<span>${esc(resp.melhor_praia_nome)}</span></p>` : ''}
      <div class="pv-ops mt-praias" role="radiogroup" aria-labelledby="mt-t-melhor_praia" data-mt-lista>${listaPraias()}</div>`),
    q(4, 'cidade_mais_divertida', t('¿Cuál fue la ciudad más divertida?'), opsCidade('cidade_mais_divertida')),
    q(5, 'ajuda', t('¿Cuánto te ayudó esta app?'), `<div class="mt-escala4" role="radiogroup" aria-labelledby="mt-t-ajuda">${AJUDA.map((a) => `<button type="button" role="radio" class="pv-op${resp.ajuda === a ? ' on' : ''}" data-mt-r="ajuda" data-v="${a}" aria-checked="${resp.ajuda === a}"><span>${t(ROT_AJUDA[a])}</span></button>`).join('')}</div>`),
    q(6, 'nps', t('De 0 a 10, ¿cuánto le recomendarías este viaje a un amigo o a tu familia?'), `<div class="mt-nps" role="radiogroup" aria-labelledby="mt-t-nps">${Array.from({ length: 11 }, (_, i) => `<button type="button" role="radio" class="${resp.nps === i ? 'on' : ''}" data-mt-r="nps" data-v="${i}" aria-checked="${resp.nps === i}">${i}</button>`).join('')}</div>
      <div class="mt-nps-leg"><span>${t('Nada probable')}</span><span>${t('Muy probable')}</span></div>`),
    q(7, 'estrelas', t('Para cerrar: ¿cuántas estrellas le das a la app?'), `<div class="mt-estrelas" role="radiogroup" aria-labelledby="mt-t-estrelas">${[1, 2, 3, 4, 5].map((i) => `<button type="button" role="radio" class="${(resp.estrelas || 0) >= i ? 'on' : ''}" data-mt-r="estrelas" data-v="${i}" aria-checked="${resp.estrelas === i}" aria-label="${t(i === 1 ? '{n} estrella' : '{n} estrellas', { n: i })}">${ESTRELA}</button>`).join('')}</div>`),
  ].join('');
}

export const encuesta = {
  classe: 'sem-abas tela-metricas', semEstado: true, formulario: true, usaConta: true,
  render() {
    const topo = cab(t('Encuesta de fin de viaje'));
    if (!usavel()) return `${topo}<div class="pf"><div class="pv-card vidro"><p>${t('Esta función todavía no está disponible.')}</p></div></div>`;
    carregarMetricas();
    if (!metricas.pronto) return `${topo}<div class="carregando" role="status">${ic('atualizar')}<span>${t('Cargando…')}</span></div>`;
    const admin = ehAdmin();
    if (!metricas.temporada && !admin) {
      return `${topo}<div class="pf"><div class="pv-card vidro"><b>${t('La encuesta se abre el último día de tu pase')}</b><p>${t('Ese día aparece acá y en el inicio de la app. Son siete preguntas sobre tu viaje.')}</p>${link('/', t('Volver al inicio'), 'btn-sec')}</div></div>`;
    }
    if (resp.uid !== conta.usuario.id) {
      const p = metricas.pesquisa || {};
      Object.assign(resp, { uid: conta.usuario.id, editar: false, busca: '', cidade_mais_ficou: p.cidade_mais_ficou, cidade_mais_gostou: p.cidade_mais_gostou, melhor_praia: p.melhor_praia,
        melhor_praia_nome: p.melhor_praia_nome, cidade_mais_divertida: p.cidade_mais_divertida, ajuda: p.ajuda, nps: p.nps, estrelas: p.estrelas });
    }
    if (metricas.pesquisa && !resp.editar) {
      return `${topo}<div class="pf"><div class="pv-fim vidro mt-gracias"><span class="mt-ic">${ESTRELA}</span><h1>${t('¡Gracias por contarnos!')}</h1>
        <p>${t('Tus respuestas nos ayudan a mejorar el SC Explorer para la próxima temporada.')}</p></div>
        <div class="pv-acoes"><button type="button" class="btn-sec" data-mt-editar>${t('Cambiar mis respuestas')}</button>${link('/', t('Volver al inicio'), 'btn-pri')}</div></div>`;
    }
    return `${topo}
      <form class="mt-form" data-mt-pesquisa novalidate>
        ${admin ? `<p class="mt-fin aviso">${ic('alerta')}<span>${t('Vista previa de administrador: las respuestas no se guardan.')}</span></p>` : ''}
        <p class="mt-fin">${ic('info')}<span>${t('Siete preguntas rápidas sobre tu viaje. Nos ayudan a mejorar el SC Explorer para la próxima temporada.')}</span></p>
        ${perguntas()}
        <div class="mt-acoes">${alerta()}<button type="submit" class="btn-pri ct-btn"><span class="ct-btn-t">${t('Enviar respuestas')}</span><span class="ct-spin" aria-hidden="true"></span></button></div>
      </form>`;
  },
  depois(main) {
    main.querySelector('[data-mt-editar]')?.addEventListener('click', () => { resp.editar = true; redesenhar(); });
    const form = main.querySelector('[data-mt-pesquisa]'); if (!form) return;
    const f = ligarForm(form);
    const marcar = (k) => {
      const sec = form.querySelector(`[data-q="${k}"]`);
      sec.classList.remove('com-erro'); sec.querySelector('.mt-erro').hidden = true;
      if (!faltaNaPesquisa(resp).length) f.alerta('');
      sec.querySelectorAll('[data-mt-r]').forEach((b) => {
        const v = k === 'nps' || k === 'estrelas' ? +b.dataset.v : b.dataset.v;
        const on = k === 'estrelas' ? (resp.estrelas || 0) >= v : resp[k] === v;
        b.classList.toggle('on', on); b.setAttribute('aria-checked', String(resp[k] === v));
      });
    };
    form.addEventListener('click', (e) => {
      const b = e.target.closest('[data-mt-r]');
      if (b) { const k = b.dataset.mtR; resp[k] = k === 'nps' || k === 'estrelas' ? +b.dataset.v : b.dataset.v; marcar(k); return; }
      const p = e.target.closest('[data-mt-praia]');
      if (p) {
        const pr = PRAIAS.find((x) => x.id === p.dataset.mtPraia); if (!pr) return;
        resp.melhor_praia = pr.id; resp.melhor_praia_nome = pr.nome;
        const sec = form.querySelector('[data-q="melhor_praia"]');
        sec.classList.remove('com-erro'); sec.querySelector('.mt-erro').hidden = true;
        let esc2 = sec.querySelector('.mt-escolhida');
        if (!esc2) { esc2 = document.createElement('p'); esc2.className = 'mt-escolhida'; sec.querySelector('[data-mt-lista]').before(esc2); }
        esc2.innerHTML = `${ic('check')}<span>${esc(pr.nome)}</span>`;
        sec.querySelectorAll('[data-mt-praia]').forEach((x) => { const on = x.dataset.mtPraia === pr.id; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); });
      }
    });
    form.querySelector('[data-mt-busca]').addEventListener('input', (e) => { resp.busca = e.target.value; form.querySelector('[data-mt-lista]').innerHTML = listaPraias(); });
    form.querySelector('[data-mt-busca]').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      f.alerta('');
      const falta = faltaNaPesquisa(resp);
      if (falta.length) {
        for (const k of falta) { const s = form.querySelector(`[data-q="${k}"]`); s.classList.add('com-erro'); s.querySelector('.mt-erro').hidden = false; }
        f.alerta(t('Falta responder {n} pregunta(s).', { n: falta.length }));
        form.querySelector(`[data-q="${falta[0]}"]`).scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
      f.ocupado(true);
      const r = await salvarPesquisa(resp);
      f.ocupado(false);
      if (r.erro) { f.alerta(t(r.erro), ehAdmin() ? 'ok' : 'erro'); return; }
      resp.editar = false;
      redesenhar();
    });
  },
};

export { pesquisaAberta };
