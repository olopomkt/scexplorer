// Peças dos formulários de conta e suporte: campo com rótulo, ícone e erro inline; mostrar/ocultar senha;
// medidor de força; botão com carregamento; alerta geral. HTML em texto (o resto do app é igual).
import { t } from '../i18n.js';
import { ic, esc } from '../ui.js';
import { forcaSenha } from '../dados/senha.js';

export const irPara = (url) => window.dispatchEvent(new CustomEvent('sce-ir', { detail: url }));

const OLHO = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
const OLHO_X = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7c1.8 0 3.4-.5 4.8-1.3M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
export const CADEADO = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>';
export const ENVELOPE = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>';

/**
 * Campo de formulário. tipo: email | password | text | textarea. `ac` = autocomplete; `im` = inputmode.
 * senha:true → botão de mostrar/ocultar; forca:true → medidor de força embaixo.
 */
export function campo({ id, rot, tipo = 'text', ac = 'off', im = '', valor = '', icone = '', senha = false, forca = false, ajuda = '', extra = '', max = 200 }) {
  const ico = icone === 'email' ? ENVELOPE : icone === 'senha' ? CADEADO : icone ? ic(icone) : '';
  const comum = `id="${id}" name="${id}" autocomplete="${ac}"${im ? ` inputmode="${im}"` : ''} aria-describedby="${id}-erro${ajuda ? ` ${id}-ajuda` : ''}${forca ? ` ${id}-forca` : ''}" maxlength="${max}" ${extra}`;
  const entrada = tipo === 'textarea'
    ? `<textarea ${comum} rows="6">${esc(valor)}</textarea>`
    : `<input type="${tipo}" ${comum} value="${esc(valor)}" autocapitalize="off" autocorrect="off" spellcheck="false">`;
  return `<div class="ct-campo${tipo === 'textarea' ? ' area' : ''}" data-campo="${id}">
    <label for="${id}">${rot}</label>
    <div class="ct-input">${ico}${entrada}${senha ? `<button type="button" class="ct-olho" data-olho="${id}" aria-pressed="false" aria-label="${t('Mostrar contraseña')}" title="${t('Mostrar contraseña')}">${OLHO}</button>` : ''}</div>
    ${forca ? `<div class="ct-forca" id="${id}-forca" data-forca="${id}" aria-live="polite"><div class="ct-barras" aria-hidden="true"><i></i><i></i><i></i><i></i></div><span>${t('Usá 8 caracteres o más.')}</span></div>` : ''}
    ${ajuda ? `<p class="ct-ajuda" id="${id}-ajuda">${ajuda}</p>` : ''}
    <p class="ct-erro" id="${id}-erro" hidden></p>
  </div>`;
}

export const botao = (texto, extra = '', cls = 'btn-pri') => `<button type="submit" class="${cls} ct-btn" ${extra}><span class="ct-btn-t">${texto}</span><span class="ct-spin" aria-hidden="true"></span></button>`;
export const alerta = (tipo = 'erro') => `<div class="ct-alerta ${tipo}" data-alerta role="alert" hidden></div>`;
export const caixaCheck = (id, rot, marcado) => `<label class="ct-check" for="${id}"><input type="checkbox" id="${id}" name="${id}"${marcado ? ' checked' : ''}><span class="ct-caixa" aria-hidden="true">${ic('check')}</span><span>${rot}</span></label>`;

// Liga comportamento: olho, força, limpeza do erro ao digitar. Devolve helpers do formulário.
export function ligarForm(form, { email = () => '' } = {}) {
  form.querySelectorAll('[data-olho]').forEach((b) => b.addEventListener('click', () => {
    const inp = form.querySelector(`#${b.dataset.olho}`);
    const mostrar = inp.type === 'password';
    inp.type = mostrar ? 'text' : 'password';
    b.setAttribute('aria-pressed', String(mostrar));
    const rot = t(mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña');
    b.setAttribute('aria-label', rot); b.title = rot;
    b.innerHTML = mostrar ? OLHO_X : OLHO;
    inp.focus({ preventScroll: true });
    const fim = inp.value.length; try { inp.setSelectionRange(fim, fim); } catch { /* email */ }
  }));
  form.querySelectorAll('[data-forca]').forEach((m) => {
    const inp = form.querySelector(`#${m.dataset.forca}`);
    const pintar = () => {
      const f = forcaSenha(inp.value, email());
      m.dataset.nivel = String(inp.value ? f.nivel : 0);
      m.querySelector('span').textContent = inp.value ? `${t(f.rotulo)} · ${t(f.dica)}` : t('Usá 8 caracteres o más.');
    };
    inp.addEventListener('input', pintar); pintar();
  });
  form.addEventListener('input', (e) => { const c = e.target.closest('.ct-campo'); if (c?.classList.contains('com-erro')) erroCampo(c.dataset.campo, ''); });
  const al = form.querySelector('[data-alerta]');
  const btn = form.querySelector('.ct-btn');
  function erroCampo(id, msg) {
    const c = form.querySelector(`[data-campo="${id}"]`); if (!c) return;
    const p = c.querySelector('.ct-erro'), inp = c.querySelector('input,textarea');
    c.classList.toggle('com-erro', !!msg);
    p.hidden = !String(msg || '').trim(); p.textContent = String(msg || '').trim(); // ' ' = só marca o campo (a mensagem está no alerta)
    if (inp) inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) { c.classList.remove('treme'); void c.offsetWidth; c.classList.add('treme'); }
  }
  return {
    erroCampo,
    focar: (id) => form.querySelector(`#${id}`)?.focus(),
    alerta(msg, tipo = 'erro', html = false) {
      if (!al) return;
      al.className = `ct-alerta ${tipo}`; al.hidden = !msg;
      if (html) al.innerHTML = msg; else al.textContent = msg || '';
    },
    ocupado(sim) {
      if (!btn) return;
      btn.disabled = sim; btn.setAttribute('aria-busy', String(sim)); btn.classList.toggle('carregando', sim);
    },
    valor: (id) => (form.querySelector(`#${id}`)?.value ?? ''),
  };
}

export const EMAIL_OK = (s) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(s).trim());
