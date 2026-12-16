// Central de ayuda: perguntas frequentes (regras dos termos, sem inventar), formulário que manda e-mail pela
// função /api/suporte (com dados técnicos anexados e VISÍVEIS) e outros canais lidos de conteudo/suporte.js
// (canal vazio não aparece).
import { t } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, esc, cab, link } from '../ui.js';
import { campo, botao, alerta, ligarForm, EMAIL_OK } from './form.js';
import { CANAIS } from '../conteudo/suporte.js';
import { conta, tokenAtual, urlTermos } from '../dados/conta.js';
import { estaInstalado, nomeAparelho } from '../dados/plataforma.js';

const VERSAO = typeof __VERSAO__ !== 'undefined' ? __VERSAO__ : 'dev';
const ASSUNTOS = [['pase', 'Pase y pago'], ['cuenta', 'Cuenta y acceso'], ['avisos', 'Avisos en el celular'], ['instalar', 'Instalar la app'], ['datos', 'Datos de la app'], ['otro', 'Otro tema']];
const memoria = { assunto: '', mensagem: '', email: '' };

const FAQ = [
  ['¿Cómo instalo la app en el celular?', 'En iPhone: abrí la app en Safari, tocá Compartir y después "Agregar a inicio". En Android: abrila en Chrome y tocá "Instalar" (o el menú ⋮ y "Instalar app"). No hace falta pasar por la tienda de apps.'],
  ['¿Cómo activo los avisos en el celular?', 'En Perfil, tocá "Avisos en el celular" y aceptá el permiso. Ahí mismo elegís qué avisos querés recibir. Nunca mandamos avisos de 22h a 7h. En iPhone, los avisos funcionan solo con la app instalada en la pantalla de inicio (iOS 16.4 o superior).'],
  ['¿Cuándo empieza y termina mi pase?', 'El acceso empieza a las 0:00 del día de llegada que elegiste y termina a las 23:59 del último día, en horario de Brasilia. Ningún pase va más allá del 15/03/2027. Los días corren desde la llegada aunque no abras la app. En Mi cuenta ves cuántos días te quedan.'],
  ['¿En cuántos celulares puedo usar el pase?', 'En hasta 2 celulares a la vez, todos con el mismo e-mail y la misma contraseña. Si entrás en un tercero, te mostramos la lista para desconectar uno (el más antiguo viene marcado). En Mi cuenta ves y desconectás los celulares.'],
  ['Me olvidé la contraseña', 'En Entrar, tocá "¿Olvidaste tu contraseña?" y escribí el e-mail de la compra. Te mandamos un enlace para crear una nueva. Si no lo ves en unos minutos, mirá en spam y promociones.'],
  ['¿Puedo cambiar la fecha de llegada?', 'Sí, antes de que empiece tu acceso y hasta 24 horas antes de la fecha original, hasta 2 veces por compra. Escribinos desde esta central con el e-mail de la compra. Una vez que el acceso empezó, la fecha ya no se puede cambiar.'],
  ['¿Cómo pido un reembolso?', 'Podés arrepentirte hasta 7 días corridos después de la compra, con reembolso total. Si tu acceso todavía no empezó, podés cancelar hasta 10 días corridos después de la compra, también con reembolso total. Una vez que el acceso empezó, no hay reembolso por los días ya disponibles, salvo dentro de los 7 días, por una falla nuestra o cuando la ley lo garantice. Pedilo desde esta central con el e-mail de la compra: el reembolso se hace por Stripe al mismo medio de pago.'],
];

function permissaoPush() {
  if (!('Notification' in window) || !('PushManager' in window)) return 'sin soporte';
  return Notification.permission; // granted | denied | default
}
export function dadosTecnicos() {
  return { versao: VERSAO, aparelho: nomeAparelho(), idioma: prefs.idioma, instalado: estaInstalado() ? 'sí' : 'no', push: permissaoPush(), conta: conta.usuario ? 'con sesión' : 'sin sesión' };
}

function canais() {
  const l = [];
  const zap = String(CANAIS.whatsapp || '').replace(/\D/g, '');
  if (zap) l.push({ i: 'fala', rot: 'WhatsApp', val: `+${zap}`, copiar: `+${zap}`, url: `https://wa.me/${zap}` });
  const ig = String(CANAIS.instagram || '').replace(/^@/, '').trim();
  if (ig) l.push({ i: 'camera', rot: 'Instagram', val: `@${ig}`, copiar: `@${ig}`, url: `https://www.instagram.com/${encodeURIComponent(ig)}/` });
  const em = String(CANAIS.email || '').trim();
  if (EMAIL_OK(em)) l.push({ i: 'info', rot: 'E-mail', val: em, copiar: em, url: `mailto:${em}` });
  return l;
}

export const suporte = {
  classe: 'tela-soporte', semEstado: true, formulario: true,
  render() {
    const tec = dadosTecnicos();
    const outros = canais();
    const email = memoria.email || conta.usuario?.email || '';
    return `${cab(t('Central de ayuda'))}
      <div class="pf ct-sup">
        <div class="ct-sup-topo vidro"><span class="ct-sup-i">${ic('fala', 'grad', 'width:28px;height:28px')}</span><div><b>${t('¿En qué te ayudamos?')}</b><p>${t('Mirá primero las preguntas frecuentes. Si no está ahí, escribinos y te respondemos por e-mail.')}</p></div></div>
        <div class="pf-g"><h2>${t('Preguntas frecuentes')}</h2>
          <div class="ct-faq">${FAQ.map(([q, r]) => `<details class="vidro"><summary><span>${t(q)}</span>${ic('mais', 'mais')}</summary><p>${t(r)}</p></details>`).join('')}</div>
          <p class="pf-nota"><a href="${urlTermos()}" rel="noopener" class="ct-link">${t('Términos y condiciones completos')}</a></p>
        </div>
        <div class="pf-g" id="escribinos"><h2>${t('Escribinos')}</h2>
          <div data-sup-caixa><form class="ct-form vidro ct-sup-form" novalidate data-form-sup>
            ${alerta()}
            <div class="ct-campo" data-campo="assunto"><label for="assunto">${t('Tema')}</label>
              <div class="ct-input sel">${ic('info')}<select id="assunto" name="assunto" required aria-describedby="assunto-erro"><option value="">${t('Elegí un tema')}</option>${ASSUNTOS.map(([v, r]) => `<option value="${v}"${memoria.assunto === v ? ' selected' : ''}>${t(r)}</option>`).join('')}</select></div>
              <p class="ct-erro" id="assunto-erro" hidden></p></div>
            ${campo({ id: 'mensagem', rot: t('Tu mensaje'), tipo: 'textarea', valor: memoria.mensagem, max: 4000, ajuda: t('Contanos qué pasó y en qué pantalla. Sin datos de tarjeta.') })}
            ${campo({ id: 'email', rot: t('Tu e-mail para responderte'), tipo: 'email', ac: 'email', im: 'email', valor: email, icone: 'email' })}
            <div class="ct-hp" aria-hidden="true"><label for="sitio">Sitio web</label><input id="sitio" name="sitio" tabindex="-1" autocomplete="off"></div>
            <details class="ct-tec"><summary>${ic('info')}<span>${t('Se envía junto con tu mensaje')}</span>${ic('mais', 'mais')}</summary>
              <dl>${[['Versión', tec.versao], ['Dispositivo', tec.aparelho], ['Idioma', tec.idioma.toUpperCase()], ['App instalada', t(tec.instalado === 'sí' ? 'Sí' : 'No')], ['Permiso de avisos', t({ granted: 'Permitido', denied: 'Bloqueado', default: 'Sin responder', 'sin soporte': 'No disponible' }[tec.push])], ['Cuenta', t(tec.conta === 'con sesión' ? 'Con sesión' : 'Sin sesión')]].map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
              <p>${t('Nos ayuda a encontrar el problema más rápido. No incluye tu ubicación ni tus favoritos.')}</p></details>
            ${botao(t('Mandar mensaje'))}
          </form></div>
        </div>
        ${outros.length ? `<div class="pf-g"><h2>${t('Otros canales')}</h2><div class="pf-l vidro">${outros.map((c) => `<div class="ct-canal">${ic(c.i)}<span><small>${c.rot}</small><b>${esc(c.val)}</b></span>
          <button type="button" class="btn-sec mini" data-copiar="${esc(c.copiar)}">${t('Copiar')}</button><a class="btn-sec mini" href="${esc(c.url)}" rel="noopener" target="_blank">${t('Abrir')}</a></div>`).join('')}</div></div>` : ''}
        ${conta.usuario ? '' : `<p class="rodape-m">${t('¿Tenés cuenta?')} ${link('/entrar?volver=/soporte', t('Entrá'), 'ct-link')} ${t('y completamos tu e-mail.')}</p>`}
      </div>`;
  },
  depois(main) {
    main.querySelectorAll('[data-copiar]').forEach((b) => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copiar); } catch { /* sem permissão: o texto está na tela */ }
      const antes = b.textContent; b.textContent = t('Copiado'); b.classList.add('on');
      setTimeout(() => { b.textContent = antes; b.classList.remove('on'); }, 1800);
    }));
    const caixa = main.querySelector('[data-sup-caixa]'); if (!caixa) return;
    const form = caixa.querySelector('form'), f = ligarForm(form);
    const aberto = Date.now();
    form.addEventListener('input', (e) => { if (e.target.id in memoria) memoria[e.target.id] = e.target.value; });
    form.querySelector('#assunto').addEventListener('change', (e) => { memoria.assunto = e.target.value; f.erroCampo('assunto', ''); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const assunto = f.valor('assunto'), mensagem = f.valor('mensagem').trim(), email = f.valor('email').trim();
      let primeiro = null;
      if (!assunto) { f.erroCampo('assunto', t('Elegí un tema.')); primeiro ||= 'assunto'; }
      if (mensagem.length < 10) { f.erroCampo('mensagem', t('Contanos un poco más (10 caracteres o más).')); primeiro ||= 'mensagem'; }
      if (!EMAIL_OK(email)) { f.erroCampo('email', t(email ? 'Ese e-mail no parece válido. Revisalo.' : 'Escribí tu e-mail.')); primeiro ||= 'email'; }
      if (primeiro) { f.focar(primeiro); return; }
      f.alerta(''); f.ocupado(true);
      let r = null, j = {};
      try {
        const tk = await tokenAtual().catch(() => null);
        r = await fetch('/api/suporte', { method: 'POST', headers: { 'content-type': 'application/json', ...(tk ? { authorization: `Bearer ${tk}` } : {}) },
          body: JSON.stringify({ assunto, mensagem, email, idioma: prefs.idioma, tecnico: dadosTecnicos(), sitio: f.valor('sitio'), ms: Date.now() - aberto }) });
        j = await r.json().catch(() => ({}));
      } catch { /* rede */ }
      f.ocupado(false);
      if (!r) { f.alerta(t('Sin conexión. Revisá tu internet y probá de nuevo.')); return; }
      if (r.status === 429) { f.alerta(t('Mandaste varios mensajes seguidos. Esperá unos minutos y probá de nuevo.')); return; }
      if (r.status === 503) { f.alerta(t('La central de ayuda todavía no está activa. Probá de nuevo más tarde.')); return; }
      if (r.status === 400) { const campoErro = { email: 'email', assunto: 'assunto', mensagem: 'mensagem' }[j.erro]; if (campoErro) { f.erroCampo(campoErro, t('Revisá este campo.')); f.focar(campoErro); } else f.alerta(t('Algo salió mal. Probá de nuevo en unos minutos.')); return; }
      if (!r.ok) { f.alerta(t('No pudimos mandar tu mensaje. Probá de nuevo en unos minutos.')); return; }
      memoria.assunto = ''; memoria.mensagem = '';
      caixa.innerHTML = `<div class="ct-estado vidro" tabindex="-1"><span class="ct-selo check"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path class="ct-traco" d="M5 12.5 10 17.5 19 7"/></svg></span>
        <h2>${t('¡Mensaje enviado!')}</h2><p>${t('Te respondemos a {e} lo antes posible.', { e: `<b>${esc(email)}</b>` })}${j.copia ? ` ${t('Te mandamos una confirmación por e-mail.')}` : ''}</p>
        <div class="ct-proto"><small>${t('Número de atención')}</small><b>${esc(j.protocolo || '')}</b></div>
        <div class="ct-acoes"><a href="/" data-link class="btn-pri">${t('Volver a la app')}${ic('seta')}</a></div></div>`;
      caixa.querySelector('.ct-estado').focus();
    });
  },
};
