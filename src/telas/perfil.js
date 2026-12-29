// Perfil (idioma, tema, avisos, favoritas, instalar) e a boas-vindas da primeira abertura.
import { t } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, link, cab, img, esc } from '../ui.js';
import { PERGUNTAS, PASSOS, temPerfil } from '../motor/perfil.js';
import { praia } from '../conteudo/lugares.js';
import { lugar } from '../conteudo/catalogo.js';
import { suportaPush, inscricaoAtual, ativarPush, desativarPush, enviarTeste } from '../dados/push.js';
import { CIDADES_AVISO, slugDeCidade, nomeDeCidade } from '../dados/avisos-regras.js';
import { cartaoInstalar, preTelaAvisos, botaoInstalar } from './instalar.js';
import { plataforma, estaInstalado } from '../dados/plataforma.js';
import { conta, contaDisponivel } from '../dados/conta.js';
import { nomeLugar, cidadeAtual } from '../dados/cidade.js';
import { cartaoPasse } from './conta.js';
import { blocoMetricas } from './metricas.js';

// Conta no topo do Perfil: logado = e-mail + passe + "Mi cuenta"; fora = entrar / comprar.
function blocoConta() {
  if (!contaDisponivel()) return '';
  if (!conta.pronta) return `<div class="pf-g"><h2>${t('Tu cuenta')}</h2><div class="ct-eu vidro carregando mini">${ic('atualizar')}</div></div>`;
  if (!conta.usuario) {
    return `<div class="pf-g"><h2>${t('Tu cuenta')}</h2><div class="pv-card vidro destaque ct-entrar-card"><b>${t('Entrá con el e-mail de la compra')}</b><p>${t('Con tu cuenta ves tu pase y usás la app en hasta 2 celulares.')}</p>
      <div class="ct-acoes-l">${link('/entrar?volver=/perfil', `${t('Entrar')}${ic('seta')}`, 'btn-pri')}${link('/pase', t('Ver pases'), 'btn-sec')}</div></div></div>`;
  }
  return `<div class="pf-g"><h2>${t('Tu cuenta')}</h2>
    ${link('/cuenta', `<span class="ct-avatar" aria-hidden="true">${esc((conta.usuario.email || '?')[0].toUpperCase())}</span><span><small>${t('Entraste como')}</small><b>${esc(conta.usuario.email)}</b></span>${ic('seta', 'seta')}`, 'ct-eu vidro ct-eu-link')}
    ${cartaoPasse()}</div>`;
}

// Ajustes dos avisos no celular: cidades do trânsito (padrão: a Grande Florianópolis; a cidade atual, se já conhecida sem pedir
// permissão, aparece como sugestão de um toque), horário de silêncio e a notificação de teste (ligada em depois()).
function ajustesCelular() {
  const sel = prefs.avisoCidades; // null = todas
  const aqui = slugDeCidade(cidadeAtual());
  const bt = (k, rot, on, extra = '') => `<button type="button" data-aviso-cidade="${k}" aria-pressed="${on}" class="${on ? 'on' : ''}">${extra}${esc(rot)}</button>`;
  const cidades = [bt('todas', t('Gran Florianópolis'), !sel), ...CIDADES_AVISO.map(([k, n]) => bt(k, n, !!sel?.includes(k), k === aqui ? ic('pino') : ''))].join('');
  const sugestao = aqui && !sel ? `<button type="button" class="av-sug" data-aviso-cidade="${aqui}">${ic('pino')}<span>${t('Estás en {c}. ¿Solo los avisos de tránsito de ahí?', { c: esc(nomeDeCidade(aqui)) })}</span></button>` : '';
  return `<div class="pf-l vidro av-ajustes">
      <div class="av-aj-cid"><span class="av-aj-tit">${ic('carro')}${t('Tránsito: avisos de estas ciudades')}</span>
        <div class="chips solto" role="group" aria-label="${t('Tránsito: avisos de estas ciudades')}">${cidades}</div>${sugestao}</div>
      <button type="button" class="pf-r" data-aviso-silencio aria-pressed="${prefs.avisoSilencio}">${ic('lua')}<span>${t('Horario de silencio')}<small>${t('De 22 h a 7 h (hora de Brasil) solo llegan las alertas graves del INMET (naranja y roja). Lo demás espera a las 7 h.')}</small></span><span class="sw${prefs.avisoSilencio ? ' on' : ''}"></span></button>
      <div class="av-teste"><button type="button" class="btn-sec" data-push-teste disabled>${ic('sino')}${t('Enviar notificación de prueba')}</button><small data-push-teste-msg role="status" aria-live="polite">${t('Activá los avisos en el celular para probar.')}</small></div>
    </div>
    <p class="pf-nota">${t('De 3 a 6 avisos por día (las alertas graves del INMET no cuentan). Se ajustan a dónde te hospedás y a tus playas favoritas.')}</p>`;
}

const IDIOMAS = [['es', 'Español'], ['pt', 'Português'], ['en', 'English']];
const marca = () => `<svg viewBox="0 0 128 72" aria-hidden="true"><use href="#marca"/></svg><div class="wm"><b>SC</b> Explorer</div>`;

export const perfil = {
  usaConta: true,
  render(ctx) {
    const sw = (k, rot, i) => `<button type="button" class="pf-r" data-aviso="${k}" aria-pressed="${prefs.avisos[k] !== false}">${ic(i)}<span>${t(rot)}</span><span class="sw${prefs.avisos[k] !== false ? ' on' : ''}"></span></button>`;
    const favs = prefs.favs.map(praia).filter(Boolean);
    const temaAtual = prefs.tema || 'auto';
    return `${cab(t('Perfil y ajustes'), { voltar: false })}
      <div class="pf">
        ${blocoConta()}
        ${blocoMetricas()}
        ${cartaoInstalar()}
        <div class="pf-g"><h2>${t('Tu perfil de viaje')}</h2>${temPerfil()
          ? `<div class="pv-card vidro"><dl class="pv-res">${resumoViagem().map(([k, txt]) => `<div><dt>${ic(ICONE_PERG[k])}${t(PERGUNTAS[k].tit)}</dt><dd>${esc(txt)}</dd></div>`).join('')}</dl>${link('/mi-perfil?paso=1', `${ic('atualizar')}${t('Editar perfil')}`, 'btn-sec')}</div>`
          : `<div class="pv-card vidro destaque"><b>${t('Configurá tu perfil para recibir mejores sugerencias')}</b><p>${t('Cinco preguntas rápidas: con quién viajás, tu ritmo, qué te gusta y cómo te movés.')}</p>${link('/mi-perfil?paso=1', `${t('Configurar ahora')}${ic('seta')}`, 'btn-pri')}</div>`}</div>
        <div class="pf-g"><h2>${t('Idioma')}</h2><div class="seg3">${IDIOMAS.map(([k, r]) => `<button type="button" data-set-idioma="${k}" aria-pressed="${prefs.idioma === k}">${r}</button>`).join('')}</div></div>
        <div class="pf-g"><h2>${t('Tema')}</h2><div class="seg3">${[['escuro', 'Oscuro'], ['claro', 'Claro'], ['auto', 'Automático']].map(([k, r]) => `<button type="button" data-set-tema="${k}" aria-pressed="${temaAtual === k}">${t(r)}</button>`).join('')}</div>
          <p class="pf-nota">${t('El tema claro "Sol fuerte" se lee mejor en la playa, bajo el sol.')}</p></div>
        <div class="pf-g" id="ajustes-avisos"><h2>${t('Qué mostrar en Avisos')}</h2><div class="pf-l vidro">
          ${sw('chuva', 'Lluvia y tormentas', 'chuva')}${sw('uv', 'UV alto y calor', 'sol')}${sw('transito', 'Filas y accidentes, con el desvío', 'carro')}${sw('praia', 'Playas casi llenas y adónde ir', 'guarda')}${sw('plano', 'Plan del día: mañana, vuelta y noche', 'calendario')}${sw('mar', 'Mar agitado y viento', 'ondas')}
        </div><p class="pf-nota">${t('Los avisos oficiales del INMET se muestran siempre.')}</p>
          <div class="pf-l vidro push-l" data-push-bloco>
            <button type="button" class="pf-r" data-push>${ic('sino')}<span>${t('Avisos en el celular')}<small data-push-estado>${t('De 3 a 6 por día: tu plan de la mañana, filas con el desvío listo, playas llenas, lluvia y la vuelta.')}</small></span><span class="sw" data-push-sw></span></button>
          </div>
          ${ajustesCelular()}</div>
        <div class="pf-l vidro">
          ${link('/mi-dia', `${ic('calendario')}<span>${t('Mi día')}</span><em>${prefs.meuDia.filter(lugar).length}${ic('seta', 'seta')}</em>`, 'pf-r')}
          ${link('/explorar?cat=favs', `${ic('coracao')}<span>${t('Favoritos')}</span><em>${favs.length + prefs.lugaresFav.filter(lugar).length}${ic('seta', 'seta')}</em>`, 'pf-r')}
          ${link('/sos', `${ic('saude')}<span>${t('Emergencias')}</span><em>${ic('seta', 'seta')}</em>`, 'pf-r')}
          ${link('/guias-premium', `${ic('sacola')}<span>${t('Guías premium')}</span><em>${ic('seta', 'seta')}</em>`, 'pf-r')}
          ${link('/?tutorial=1', `${ic('info')}<span>${t('Ver tutorial')}</span><em>${ic('seta', 'seta')}</em>`, 'pf-r')}
          ${link('/soporte', `${ic('fala')}<span>${t('Central de ayuda')}</span><em>${ic('seta', 'seta')}</em>`, 'pf-r')}
          <a class="pf-r" href="https://www.instagram.com/app.sc.explorer/" target="_blank" rel="noopener">${ic('camera')}<span>@app.sc.explorer</span><em>${ic('externo', 'seta')}</em></a>
        </div>
        <p class="rodape-m">${t('Tus elecciones quedan guardadas solo en este dispositivo.')}<br>SC Explorer</p>
      </div>`;
  },
  // estado do push só se conhece de forma assíncrona: o bloco se atualiza sozinho, sem redesenhar a tela
  async depois(raiz) {
    const bt = raiz.querySelector('[data-push]'); if (!bt) return;
    const sw = raiz.querySelector('[data-push-sw]'), txt = raiz.querySelector('[data-push-estado]');
    const teste = raiz.querySelector('[data-push-teste]'), testeMsg = raiz.querySelector('[data-push-teste-msg]');
    let esperaTeste = false; // depois de um teste enviado, o botão descansa 1 min (o servidor também limita)
    const marcar = (on, msg) => {
      sw.classList.toggle('on', on); bt.setAttribute('aria-pressed', on); if (msg) txt.textContent = msg;
      if (teste) { teste.disabled = !on || esperaTeste; if (on && !esperaTeste) testeMsg.textContent = t('Llega solo a este celular, en unos segundos.'); else if (!on) testeMsg.textContent = t('Activá los avisos en el celular para probar.'); }
    };
    teste?.addEventListener('click', async () => {
      teste.disabled = true; testeMsg.textContent = t('Enviando…');
      const r = await enviarTeste();
      testeMsg.textContent = {
        ok: t('Listo: te mandamos una notificación de prueba. Si no aparece, revisá los permisos de notificaciones del celular.'),
        espera: t('Esperá un minuto para mandar otra prueba.'),
        'sem-inscricao': t('Activá los avisos en el celular para probar.'),
        expirada: t('Este celular dejó de recibir avisos. Activalos de nuevo.'),
        'sem-sessao': t('Entrá en tu cuenta para probar.'),
        erro: t('No pudimos enviar ahora. Probá de nuevo más tarde.'),
      }[r];
      if (r === 'expirada' || r === 'sem-inscricao') { marcar(false); return; }
      if (r === 'ok' || r === 'espera') { esperaTeste = true; setTimeout(() => { esperaTeste = false; if (teste.isConnected && bt.getAttribute('aria-pressed') === 'true') teste.disabled = false; }, 60e3); return; }
      teste.disabled = false;
    });
    // iPhone no Safari (fora do app): o navegador não tem push, mas o toque explica como instalar primeiro
    if (!suportaPush() && plataforma() === 'ios' && !estaInstalado()) { txt.textContent = t('En iPhone, primero instalá la app en la pantalla de inicio.'); bt.addEventListener('click', () => preTelaAvisos()); return; }
    if (!suportaPush()) { bt.disabled = true; txt.textContent = import.meta.env.DEV ? t('Los avisos en el celular funcionan en la versión publicada.') : t('Este navegador no recibe avisos. En iPhone, instalá la app en la pantalla de inicio primero.'); return; }
    marcar(!!(await inscricaoAtual().catch(() => null)));
    bt.addEventListener('click', async () => {
      if (bt.getAttribute('aria-pressed') === 'true') { bt.disabled = true; await desativarPush(); marcar(false, t('Avisos apagados en este celular.')); bt.disabled = false; return; }
      // pedido EM CONTEXTO: primeiro a pré-tela (benefício; no iPhone fora do app, instalar antes); o toque em
      // "Activar" é o gesto que abre o pedido do navegador
      if ((await preTelaAvisos()) !== 'pedir') return;
      bt.disabled = true;
      {
        const r = await ativarPush();
        marcar(r === 'ativo', { ativo: t('Listo: te avisamos cuando haga falta.'), negado: t('Permiso negado. Habilitalo en los ajustes del navegador.'), erro: t('No pudimos activar ahora. Probá de nuevo más tarde.') }[r]);
      }
      bt.disabled = false;
    });
  },
};

// Resumo legível do perfil de viagem (para o fim da configuração e para o Perfil).
export function resumoViagem() {
  const v = prefs.viagem || {};
  const rot = (k, x) => { const o = PERGUNTAS[k].ops.find(([id]) => id === x); return o ? t(o[1]) : null; };
  return Object.keys(PERGUNTAS).map((k) => {
    const val = v[k];
    if (val == null || (Array.isArray(val) && !val.length) || (PERGUNTAS[k].so && !PERGUNTAS[k].so(v))) return null;
    return [k, Array.isArray(val) ? val.map((x) => rot(k, x)).filter(Boolean).join(', ') : rot(k, val)];
  }).filter((x) => x && x[1]);
}

const ICONE_PERG = { grupo: 'gente', criancas: 'gente', ritmo: 'relogio', finde: 'calendario', objetivo: 'alvo', gostos: 'coracao', transporte: 'carro', base: 'casa', horario: 'sol' };

// Configuração do perfil de viagem: 5 passos curtos, um toque por resposta, dá para pular.
export const configPerfil = {
  classe: 'sem-abas',
  render(ctx) {
    const v = prefs.viagem || {};
    const n = Math.min(PASSOS.length + 1, Math.max(1, +(ctx.query.get('paso') || 1)));
    const fim = n > PASSOS.length;
    const barra = `<div class="pv-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${PASSOS.length}" aria-valuenow="${Math.min(n, PASSOS.length)}">${PASSOS.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
    const topo = `<div class="pv-topo">${barra}<span>${fim ? t('Listo') : t('Paso {n} de {m}', { n, m: PASSOS.length })}</span></div>`;
    if (fim) {
      const r = resumoViagem();
      return `${cab(t('Tu perfil de viaje'))}${topo}
        <div class="pv-fim vidro"><h1>${t('¡Listo! Ya conocemos tu viaje')}</h1>
          <p>${t('Con esto elegimos playas, horarios, itinerarios y lugares para vos. Podés cambiarlo cuando quieras en Perfil.')}</p>
          <dl class="pv-res">${r.map(([k, txt]) => `<div><dt>${ic(ICONE_PERG[k])}${t(PERGUNTAS[k].tit)}</dt><dd>${esc(txt)}</dd></div>`).join('')}</dl></div>
        <div class="pv-acoes"><button type="button" class="btn-pri" data-pv-fim="/ahora">${t('Ver mis sugerencias')}${ic('seta')}</button>
          ${link('/mi-perfil?paso=1', t('Revisar respuestas'), 'btn-sec')}</div>`;
    }
    const blocos = PASSOS[n - 1].filter((k) => !PERGUNTAS[k].so || PERGUNTAS[k].so(v)).map((k) => {
      const q = PERGUNTAS[k], sel = (x) => (q.multi ? (v[k] || []).includes(x) : v[k] === x);
      return `<section class="pv-q"><h2>${t(q.tit)}${q.multi ? `<small>${t('Podés marcar varias')}</small>` : ''}</h2>
        <div class="pv-ops${q.ops.length > 4 ? ' dupla' : ''}">${q.ops.map(([id, r, i]) => `<button type="button" class="pv-op${sel(id) ? ' on' : ''}" data-pv="${k}" data-v="${id}"${q.multi ? ' data-multi' : ''} aria-pressed="${sel(id)}">${i ? ic(i) : ''}<span>${t(r)}</span>${ic('check', 'pv-ok')}</button>`).join('')}</div></section>`;
    }).join('');
    const respondeu = PASSOS[n - 1].some((k) => v[k] != null && !(Array.isArray(v[k]) && !v[k].length));
    return `${n === 1 ? `<div class="pv-intro"><h1>${t('Configuremos tu perfil')}</h1><p>${t('Cinco preguntas rápidas para darte las mejores sugerencias. Todo queda solo en tu celular.')}</p></div>` : cab(t('Tu perfil de viaje'))}
      ${topo}${blocos}
      <div class="pv-acoes">
        ${link(`/mi-perfil?paso=${n + 1}`, `${t(respondeu ? 'Siguiente' : 'Saltar esta')}${ic('seta')}`, respondeu ? 'btn-pri' : 'btn-sec')}
        ${n > 1 ? link(`/mi-perfil?paso=${n - 1}`, t('Atrás'), 'btn-ter') : `<button type="button" class="btn-ter" data-pv-fim="/">${t('Ahora no')}</button>`}
      </div>`;
  },
};

export const boasVindas = {
  classe: 'sem-topo sem-abas',
  render() {
    return `<div class="bv-foto foto escuro-fixo">${img('trilha', 1200)}<div class="bv-marca">${marca()}<small>${esc(nomeLugar())} · ${t('Litoral SC')}</small></div>${botaoInstalar('flutua')}</div>
      <div class="bv-folha">
        <h1 class="bv-tit">${t('Elegí tu idioma')}</h1>
        ${IDIOMAS.map(([k, r]) => `<button type="button" class="op vidro" data-set-idioma="${k}" aria-pressed="${prefs.idioma === k}"><span class="cod">${k.toUpperCase()}</span>${r}${ic('check')}</button>`).join('')}
        <div class="bv-tema">${[['escuro', 'Oscuro', 'lua'], ['claro', 'Claro', 'sol']].map(([k, r, i]) => `<button type="button" class="op vidro" data-set-tema="${k}" aria-pressed="${(prefs.tema || 'escuro') === k}">${ic(i)}${t(r)}</button>`).join('')}</div>
        <button type="button" class="btn-pri" data-comecar>${t('Continuar')}${ic('seta')}</button>
        <span class="bv-sub">${t('Podés cambiarlo cuando quieras en Perfil.')}</span>
      </div>`;
  },
};
