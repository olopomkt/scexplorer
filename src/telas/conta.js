// Telas da conta: entrar, esqueci a senha, nova senha (link do e-mail), criar a senha (1º acesso, obrigatória),
// verificar link, limite de 4 aparelhos, passe (sem passe → compra na landing) e "Mi cuenta".
// Não existe cadastro: a conta nasce na compra e o acesso chega por e-mail.
import { t, LANG } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, img, esc, link, cab } from '../ui.js';
import { campo, botao, alerta, caixaCheck, ligarForm, irPara, EMAIL_OK, CADEADO } from './form.js';
import { forcaSenha } from '../dados/senha.js';
import {
  conta, entrar as fazerLogin, sair, lembrar, pedirNovaSenha, definirSenha, verificarLink, desconectarAparelho,
  listarAparelhos, trocarSenha, trocarEmail, excluirConta, urlCompra, urlEliminarDatos, urlTermos, contaDisponivel, EXIGIR_PASSE, ehAdmin,
} from '../dados/conta.js';
import { INSTAGRAM } from '../conteudo/suporte.js';
import { cartaoPesquisa } from './metricas.js';

const memoria = { email: '' }; // e-mail digitado (passa de uma tela para outra sem ir para a URL)
const marca = () => `<svg viewBox="0 0 128 72" aria-hidden="true"><use href="#marca"/></svg><span class="wm"><b>SC</b> Explorer</span>`;
const PLANO = { 'pase-7': 'Pase 7 días', 'pase-14': 'Pase 14 días', 'pase-temporada': 'Pase Temporada', vitalicio: 'Pase sin vencimiento' };
export const nomePlano = (p) => t(PLANO[p] || 'Pase');
export function dataLonga(iso) {
  return new Intl.DateTimeFormat(LANG[prefs.idioma], { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date(iso)).replace(/\./g, '');
}
const destinoSeguro = (v) => (v && /^\/(?!\/)[\w\-/?=&%.]*$/.test(v) ? v : '/');

// Topo com foto de Floripa, onda animada e troca de idioma
function heroi({ titulo, sub = '', foto = 'ensPor' }) {
  return `<div class="ct-heroi foto escuro-fixo">${img(foto, 1200)}
    <svg class="ct-onda" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 38 C60 18 110 52 170 34 S290 12 400 30"/><path d="M0 50 C70 36 130 58 200 46 S320 34 400 44"/></svg>
    <div class="ct-topo"><a href="/" data-link class="ct-marca" aria-label="SC Explorer · ${t('Inicio')}">${marca()}</a>
      <button type="button" class="ct-idioma" data-ciclo-idioma aria-label="${t('Cambiar idioma')}">${ic('globo')}<span>${prefs.idioma.toUpperCase()}</span></button></div>
    <div class="ct-heroi-c">
      <h1>${titulo}</h1>${sub ? `<p>${sub}</p>` : ''}
    </div></div>`;
}
const folha = (html) => `<div class="ct-folha">${html}</div>`;
const CLASSE = 'tela-conta sem-abas sem-topo';

// Estado "listo / revisá tu e-mail" com ícone animado
const estado = ({ icone = 'check', titulo, txt, acoes = '' }) => `<div class="ct-estado" tabindex="-1"><span class="ct-selo ${icone}">${icone === 'email'
  ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>'
  : icone === 'alerta' ? ic('alerta') : '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path class="ct-traco" d="M5 12.5 10 17.5 19 7"/></svg>'}</span>
  <h2>${titulo}</h2><p>${txt}</p>${acoes}</div>`;

const MSG = {
  revogado: 'Este celular fue desconectado desde otro dispositivo. Entrá de nuevo para seguir.',
  vencida: 'Tu contraseña provisoria venció. Pedí una nueva y te la mandamos por e-mail.',
  saiu: 'Saliste de tu cuenta en este celular.',
  todos: 'Cerraste la sesión en todos los celulares.',
  excluida: 'Tu cuenta fue eliminada. Gracias por viajar con SC Explorer.',
};

// ───────────────────────── ENTRAR ─────────────────────────
export const entrar = {
  classe: CLASSE, semEstado: true, formulario: true,
  render(ctx) {
    if (conta.usuario && !conta.trocarSenha) {
      return `${heroi({ titulo: t('Ya entraste'), sub: esc(conta.usuario.email) })}${folha(`${estado({ titulo: t('Tu cuenta está abierta en este celular'), txt: t('Podés seguir usando la app o ver los datos de tu cuenta.'),
        acoes: `<div class="ct-acoes">${link(destinoSeguro(ctx.query.get('volver')), `${t('Ir a la app')}${ic('seta')}`, 'btn-pri')}${link('/cuenta', t('Mi cuenta'), 'btn-ter')}</div>` })}`)}`;
    }
    const motivo = ctx.query.get('msg') || conta.mensagem;
    const aviso = MSG[motivo] ? `<div class="ct-alerta ${motivo === 'vencida' || motivo === 'revogado' ? 'aviso' : 'info'}" role="status">${t(MSG[motivo])}</div>` : '';
    return `${heroi({ titulo: t('Entrá a tu SC Explorer'), sub: t('Playas, tránsito, clima y mar en vivo, en la palma de la mano.') })}
      ${folha(`<form class="ct-form" novalidate data-form-entrar>
        ${aviso}${alerta()}
        ${campo({ id: 'email', rot: t('E-mail de la compra'), tipo: 'text', ac: 'username', im: 'email', valor: memoria.email, icone: 'email', extra: 'required enterkeyhint="next" autocapitalize="none" spellcheck="false"' })}
        ${campo({ id: 'senha', rot: t('Contraseña'), tipo: 'password', ac: 'current-password', icone: 'senha', senha: true, extra: 'required enterkeyhint="go"' })}
        <div class="ct-linha">${caixaCheck('lembrar', t('Permanecer conectado'), lembrar())}<a href="/olvide-clave" data-link class="ct-link">${t('¿Olvidaste tu contraseña?')}</a></div>
        ${botao(t('Entrar'))}
      </form>
      <div class="ct-sep"><span>${t('¿Primera vez?')}</span></div>
      <div class="ct-pistas">
        <a class="ct-pista vidro" href="${urlCompra()}" rel="noopener">${ic('sacola')}<span><b>${t('¿Todavía no tenés tu pase?')}</b><small>${t('Comprá el pase y te mandamos el acceso por e-mail.')}</small></span>${ic('externo', 'seta')}</a>
        <a class="ct-pista vidro" href="/olvide-clave?compra=1" data-link>${ic('info')}<span><b>${t('Ya compré y no me llegó el e-mail')}</b><small>${t('Pedí una contraseña nueva con el e-mail de la compra.')}</small></span>${ic('seta', 'seta')}</a>
      </div>
      <p class="ct-rodape">${t('Una cuenta sirve para tu grupo en hasta 4 celulares.')} <a href="${urlTermos()}" rel="noopener">${t('Términos')}</a></p>`)}`;
  },
  depois(main, ctx) {
    const form = main.querySelector('[data-form-entrar]'); if (!form) return;
    const f = ligarForm(form);
    form.querySelector('#email').addEventListener('input', (e) => { memoria.email = e.target.value; });
    if (!contaDisponivel()) f.alerta(t('La cuenta todavía no está disponible en esta versión.'), 'info');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = f.valor('email').trim(), senha = f.valor('senha');
      let ruim = false;
      if (!EMAIL_OK(email) && email.toLowerCase() !== 'admin') { f.erroCampo('email', t(email ? 'Ese e-mail no parece válido. Revisalo.' : 'Escribí tu e-mail.')); ruim = true; }
      if (!senha) { f.erroCampo('senha', t('Escribí tu contraseña.')); ruim = ruim || 'senha'; }
      if (ruim) { f.focar(ruim === 'senha' ? 'senha' : 'email'); return; }
      f.alerta(''); f.ocupado(true);
      const r = await fazerLogin(email, senha, form.querySelector('#lembrar').checked);
      f.ocupado(false);
      if (r.erro) {
        if (r.codigo === 'provisoria_vencida') {
          memoria.email = email;
          f.alerta(`${esc(t(r.erro))}<a href="/olvide-clave" data-link class="btn-sec ct-alerta-b">${t('Recibir contraseña nueva')}${ic('seta')}</a>`, 'aviso', true);
        } else f.alerta(t(r.erro));
        if (r.codigo === 'invalid_credentials') { f.erroCampo('senha', ' '); f.focar('senha'); }
        return;
      }
      memoria.email = '';
      if (conta.trocarSenha) irPara('/crear-clave');
      else if (conta.aparelho.estado === 'limite') irPara('/dispositivos');
      else irPara(destinoSeguro(ctx.query.get('volver')));
    });
  },
};

// ───────────────────────── ESQUECI A SENHA ─────────────────────────
export const olvide = {
  classe: CLASSE, semEstado: true, formulario: true,
  render(ctx) {
    const compra = ctx.query.get('compra') === '1';
    return `${heroi({ titulo: t(compra ? 'Recibí tu acceso' : 'Recuperá tu contraseña'), sub: t(compra ? 'Escribí el e-mail que usaste en la compra y te mandamos un enlace para crear tu contraseña.' : 'Te mandamos un enlace para crear una contraseña nueva.'), foto: 'trilha' })}
      ${folha(`<div data-olvide><form class="ct-form" novalidate data-form-olvide>
        ${alerta()}
        ${campo({ id: 'email', rot: t(compra ? 'E-mail de la compra' : 'Tu e-mail'), tipo: 'email', ac: 'email', im: 'email', valor: memoria.email || conta.usuario?.email || '', icone: 'email', extra: 'required enterkeyhint="send"' })}
        ${botao(t('Mandar enlace'))}
        <a href="/entrar" data-link class="btn-ter">${ic('voltar')}${t('Volver a entrar')}</a>
      </form></div>`)}`;
  },
  depois(main) {
    const caixa = main.querySelector('[data-olvide]'); if (!caixa) return;
    const form = caixa.querySelector('form'), f = ligarForm(form);
    let espera = 0;
    const enviar = async (email) => {
      f.ocupado(true);
      const r = await pedirNovaSenha(email);
      f.ocupado(false);
      if (r.erro) { f.alerta(t(r.erro)); return false; }
      return true;
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = f.valor('email').trim();
      if (!EMAIL_OK(email)) { f.erroCampo('email', t(email ? 'Ese e-mail no parece válido. Revisalo.' : 'Escribí tu e-mail.')); f.focar('email'); return; }
      memoria.email = email;
      if (!(await enviar(email))) return;
      // Mesmo texto exista ou não a conta (não revela quem comprou)
      caixa.innerHTML = estado({ icone: 'email', titulo: t('Revisá tu e-mail'), txt: t('Si {e} tiene una cuenta, en unos minutos te llega un enlace para crear tu contraseña. Mirá también en spam y promociones.', { e: `<b>${esc(email)}</b>` }),
        acoes: `<div class="ct-acoes"><button type="button" class="btn-sec" data-reenviar disabled>${t('Reenviar')}<span data-conta></span></button>${link('/entrar', t('Volver a entrar'), 'btn-ter')}</div>` });
      caixa.querySelector('.ct-estado').focus();
      const b = caixa.querySelector('[data-reenviar]'), n = caixa.querySelector('[data-conta]');
      espera = 60;
      const tic = setInterval(() => { espera--; n.textContent = espera > 0 ? ` (${espera})` : ''; b.disabled = espera > 0; if (espera <= 0 || !document.body.contains(b)) clearInterval(tic); }, 1000);
      n.textContent = ` (${espera})`;
      b.addEventListener('click', async () => { b.disabled = true; const r = await pedirNovaSenha(email); n.textContent = r.erro ? ` · ${t(r.erro)}` : ` · ${t('Enviado')}`; });
    });
  },
};

// ───────────────────────── NOVA SENHA (link do e-mail) e CRIAR SENHA (1º acesso) ─────────────────────────
function formSenha({ titulo, sub, botaoTxt, obrigatoria }) {
  return `${heroi({ titulo, sub, foto: 'ensDia' })}
    ${folha(`<div data-senha-caixa><form class="ct-form" novalidate data-form-senha>
      ${obrigatoria ? `<div class="ct-quem">${ic('pessoa')}<span>${esc(conta.usuario?.email || '')}</span></div>` : ''}
      ${alerta()}
      <input type="email" name="usuario" autocomplete="username" value="${esc(conta.usuario?.email || '')}" hidden>
      ${campo({ id: 'nova', rot: t('Contraseña nueva'), tipo: 'password', ac: 'new-password', icone: 'senha', senha: true, forca: true, extra: 'required enterkeyhint="next"' })}
      ${campo({ id: 'conf', rot: t('Repetí la contraseña'), tipo: 'password', ac: 'new-password', icone: 'senha', senha: true, extra: 'required enterkeyhint="done"' })}
      ${botao(botaoTxt)}
      ${obrigatoria ? `<button type="button" class="btn-ter" data-sair-conta>${t('Salir de la cuenta')}</button>` : ''}
    </form></div>`)}`;
}
function ligarSenha(main, { obrigatoria }) {
  const caixa = main.querySelector('[data-senha-caixa]'); if (!caixa) return;
  const form = caixa.querySelector('form'), f = ligarForm(form, { email: () => conta.usuario?.email || '' });
  form.querySelector('[data-sair-conta]')?.addEventListener('click', async () => { await sair({ motivo: 'saiu' }); irPara('/entrar'); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nova = f.valor('nova'), conf = f.valor('conf');
    const fs = forcaSenha(nova, conta.usuario?.email || '');
    if (!fs.ok) { f.erroCampo('nova', t(nova ? 'La contraseña es muy débil. Usá 8 caracteres o más, con letras y números.' : 'Escribí la contraseña nueva.')); f.focar('nova'); return; }
    if (nova !== conf) { f.erroCampo('conf', t('Las contraseñas no coinciden.')); f.focar('conf'); return; }
    f.alerta(''); f.ocupado(true);
    const r = await definirSenha(nova);
    f.ocupado(false);
    if (r.erro) { f.alerta(t(r.erro)); if (/distinta/.test(r.erro)) f.erroCampo('nova', ' '); return; }
    caixa.innerHTML = estado({ titulo: t(obrigatoria ? '¡Listo! Ya tenés tu contraseña' : 'Contraseña actualizada'), txt: t('Usala para entrar en todos los celulares de tu grupo.'),
      acoes: `<div class="ct-acoes"><button type="button" class="btn-pri" data-seguir>${t('Ir a la app')}${ic('seta')}</button></div>` });
    caixa.querySelector('.ct-estado').focus();
    caixa.querySelector('[data-seguir]').addEventListener('click', () => irPara(conta.aparelho.estado === 'limite' ? '/dispositivos' : '/'));
  });
}
export const novaClave = {
  classe: CLASSE, semEstado: true, formulario: true,
  render() {
    if (!conta.pronta) return `${heroi({ titulo: t('Un momento…'), foto: 'ensDia' })}${folha(`<div class="carregando">${ic('atualizar')}</div>`)}`;
    if (!conta.usuario) {
      return `${heroi({ titulo: t('Creá una contraseña nueva'), foto: 'ensDia' })}${folha(estado({ icone: 'alerta', titulo: t('El enlace venció o ya se usó'), txt: t('Pedí uno nuevo: te lo mandamos por e-mail en unos minutos.'),
        acoes: `<div class="ct-acoes">${link('/olvide-clave', `${t('Pedir enlace nuevo')}${ic('seta')}`, 'btn-pri')}${link('/entrar', t('Volver a entrar'), 'btn-ter')}</div>` }))}`;
    }
    return formSenha({ titulo: t('Creá una contraseña nueva'), sub: t('Elegí una que no uses en otros sitios.'), botaoTxt: t('Guardar contraseña'), obrigatoria: false });
  },
  depois(main) { ligarSenha(main, { obrigatoria: false }); },
  usaConta: true,
};
export const criarClave = {
  classe: CLASSE, semEstado: true, formulario: true,
  render() {
    if (!conta.usuario) return entrar.render({ query: new URLSearchParams() });
    return formSenha({ titulo: t('Creá tu contraseña'), sub: t('Es tu primer acceso: cambiá la contraseña provisoria del e-mail por una tuya.'), botaoTxt: t('Crear contraseña y entrar'), obrigatoria: true });
  },
  depois(main, ctx) { if (!conta.usuario) entrar.depois(main, ctx); else ligarSenha(main, { obrigatoria: true }); },
};

// ───────────────────────── VERIFICAR (link dos e-mails do Supabase) ─────────────────────────
export const verificar = {
  classe: CLASSE, semEstado: true, formulario: true,
  render() { return `${heroi({ titulo: t('Confirmando…'), foto: 'ensDia' })}${folha(`<div data-verif class="carregando">${ic('atualizar')}<span>${t('Un momento…')}</span></div>`)}`; },
  async depois(main, ctx) {
    const caixa = main.querySelector('[data-verif]');
    const th = ctx.query.get('token_hash'), tipo = ctx.query.get('type');
    if (!th || !['recovery', 'email_change', 'signup', 'magiclink', 'email', 'invite'].includes(tipo)) {
      caixa.outerHTML = estado({ icone: 'alerta', titulo: t('Enlace incompleto'), txt: t('Abrí el enlace completo del e-mail o pedí uno nuevo.'), acoes: `<div class="ct-acoes">${link('/olvide-clave', t('Pedir enlace nuevo'), 'btn-pri')}</div>` });
      return;
    }
    history.replaceState(history.state, '', '/verificar'); // o token não fica no histórico
    const r = await verificarLink(th, tipo);
    if (r.erro) {
      caixa.outerHTML = estado({ icone: 'alerta', titulo: t('No pudimos confirmar'), txt: t(r.erro), acoes: `<div class="ct-acoes">${link('/olvide-clave', `${t('Pedir enlace nuevo')}${ic('seta')}`, 'btn-pri')}${link('/entrar', t('Volver a entrar'), 'btn-ter')}</div>` });
      return;
    }
    if (tipo === 'recovery') { irPara('/nueva-clave'); return; }
    if (tipo === 'email_change') {
      caixa.outerHTML = estado({ titulo: t(r.pendente ? 'Falta un paso' : 'E-mail actualizado'), txt: t(r.pendente ? 'Confirmamos esta dirección. Abrí también el enlace que mandamos a la otra para terminar el cambio.' : 'Desde ahora entrás con tu e-mail nuevo.'),
        acoes: `<div class="ct-acoes">${link('/cuenta', `${t('Mi cuenta')}${ic('seta')}`, 'btn-pri')}</div>` });
      return;
    }
    irPara(conta.trocarSenha ? '/crear-clave' : '/');
  },
};

// ───────────────────────── LIMITE DE 4 APARELHOS ─────────────────────────
export const dispositivos = {
  classe: CLASSE, semEstado: true, formulario: true,
  render() {
    const lista = conta.aparelho.lista || [];
    if (conta.aparelho.estado !== 'limite' || !lista.length) {
      return `${heroi({ titulo: t('Tus celulares'), foto: 'praiaMov' })}${folha(estado({ titulo: t('Todo en orden'), txt: t('Este celular ya está conectado a tu cuenta.'), acoes: `<div class="ct-acoes">${link('/', `${t('Ir a la app')}${ic('seta')}`, 'btn-pri')}</div>` }))}`;
    }
    return `${heroi({ titulo: t('Llegaste a 4 celulares'), sub: t('Tu pase sirve para hasta 4 celulares a la vez. Elegí uno para desconectar y entrar en este.'), foto: 'praiaMov' })}
      ${folha(`<form class="ct-form" data-form-disp>
        ${alerta()}
        <fieldset class="ct-disp"><legend class="sr">${t('Elegí el celular para desconectar')}</legend>
        ${lista.map((a, i) => `<label class="ct-disp-op vidro"><input type="radio" name="disp" value="${esc(a.id)}"${i === 0 ? ' checked' : ''}>
          <span class="ct-disp-i">${ic('celular')}</span><span class="ct-disp-t"><b>${esc(a.nome || t('Celular'))}</b><small>${t('Conectado el {d}', { d: dataLonga(a.criado_em) })} · ${t('último uso {d}', { d: dataLonga(a.visto_em) })}</small></span>
          ${i === 0 ? `<em>${t('El más antiguo')}</em>` : ''}<span class="ct-radio" aria-hidden="true"></span></label>`).join('')}
        </fieldset>
        ${botao(t('Desconectar y entrar'))}
        <button type="button" class="btn-ter" data-cancelar>${t('Cancelar y salir')}</button>
        <p class="ct-rodape">${t('El celular desconectado sale de la cuenta la próxima vez que abra la app.')}</p>
      </form>`)}`;
  },
  depois(main) {
    const form = main.querySelector('[data-form-disp]'); if (!form) return;
    const f = ligarForm(form);
    form.querySelector('[data-cancelar]').addEventListener('click', async () => { await sair({ motivo: 'saiu' }); irPara('/entrar'); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = form.querySelector('input[name="disp"]:checked')?.value; if (!id) return;
      f.ocupado(true);
      const r = await desconectarAparelho(id);
      f.ocupado(false);
      if (r.erro) { f.alerta(t(r.erro)); return; }
      if (conta.aparelho.estado === 'limite') { irPara('/dispositivos'); return; }
      irPara(conta.trocarSenha ? '/crear-clave' : '/');
    });
  },
};

// ───────────────────────── PASSE (sem passe → compra) ─────────────────────────
export const passe = {
  classe: CLASSE, semEstado: true, usaConta: true,
  render() {
    const p = conta.passe;
    if (conta.usuario && p.estado === 'ativo') {
      return `${heroi({ titulo: t('Tu pase está activo'), sub: `${nomePlano(p.plano)} · ${t('quedan {n} días', { n: p.dias })}` })}${folha(estado({ titulo: t('Todo listo'), txt: t('Válido hasta el {d} a las 23:59 (hora de Brasilia).', { d: dataLonga(p.acesso_ate) }), acoes: `<div class="ct-acoes">${link('/', `${t('Ir a la app')}${ic('seta')}`, 'btn-pri')}</div>` }))}`;
    }
    if (conta.usuario && p.estado === 'futuro') {
      return `${heroi({ titulo: t('Tu pase empieza pronto'), sub: t('Faltan {n} días', { n: p.faltan }) })}${folha(`<div class="ct-conta-reg"><b>${p.faltan}</b><span>${t('días para tu viaje')}</span></div>
        ${estado({ icone: 'check', titulo: nomePlano(p.plano), txt: t('Tu acceso empieza el {d} a las 0:00 (hora de Brasilia) y va hasta el {a}.', { d: dataLonga(p.acesso_de), a: dataLonga(p.acesso_ate) }) })}
        ${EXIGIR_PASSE ? '' : `<div class="ct-acoes">${link('/', `${t('Explorar mientras tanto')}${ic('seta')}`, 'btn-sec')}</div>`}`)}`;
    }
    const inclui = ['Tránsito en vivo en las vías principales', 'Clima, alertas oficiales y estado del mar', 'Cuánta gente hay en cada playa (estimación)', 'Avisos en el celular', 'Guía hablado con frases en portugués', 'Mapa con playas y lugares elegidos'];
    return `${heroi({ titulo: t(p.estado === 'vencido' ? 'Tu pase terminó' : 'Activá tu pase'), sub: t('Todo Florianópolis en vivo en tu celular, para tu grupo en hasta 4 celulares.'), foto: 'praiaMov' })}
      ${folha(`${p.estado === 'vencido' ? cartaoPesquisa() : ''}<ul class="ct-inclui">${inclui.map((x) => `<li>${ic('check')}<span>${t(x)}</span></li>`).join('')}</ul>
        <div class="ct-planos">
          <div class="ct-plano vidro"><b>${t('Pase 7 días')}</b><span>US$ 19</span></div>
          <div class="ct-plano vidro destaque"><b>${t('Pase 14 días')}</b><span>US$ 29</span></div>
          <div class="ct-plano vidro"><b>${t('Pase Temporada')}</b><span>US$ 49</span><small>${t('hasta el 15/03/2027')}</small></div>
        </div>
        <p class="ct-rodape">${t('Pago único en dólares, sin suscripción. El acceso empieza el día que llegás.')}</p>
        <div class="ct-acoes"><a class="btn-pri" href="${urlCompra()}" rel="noopener">${t('Ver los pases')}${ic('externo')}</a>
          ${conta.usuario ? `<p class="ct-rodape">${t('Entraste como {e}. ¿Compraste con otro e-mail? Entrá con ese.', { e: `<b>${esc(conta.usuario.email)}</b>` })}</p><button type="button" class="btn-ter" data-sair-pase>${t('Entrar con otro e-mail')}</button>`
    : link('/entrar', t('Ya compré: entrar'), 'btn-ter')}</div>`)}`;
  },
  depois(main) { main.querySelector('[data-sair-pase]')?.addEventListener('click', async () => { await sair(); irPara('/entrar'); }); },
};

// ───────────────────────── MI CUENTA ─────────────────────────
export function cartaoPasse() {
  const p = conta.passe;
  if (ehAdmin()) return `<div class="ct-passe ativo"><div class="ct-passe-t"><span class="pilula ok">${ic('check')}${t('Administrador')}</span><b>${t('Acceso total')}</b></div><small>${t('Todo el contenido, sin pase y sin límite de celulares.')}</small></div>`;
  if (p.estado === 'ativo' && p.plano === 'vitalicio') {
    return `<div class="ct-passe ativo"><div class="ct-passe-t"><span class="pilula ok">${ic('check')}${t('Activo')}</span><b>${nomePlano(p.plano)}</b></div><small>${t('Acceso concedido por el equipo de SC Explorer, sin fecha de vencimiento.')}</small></div>`;
  }
  if (p.estado === 'ativo') {
    const total = Math.max(1, Math.round((new Date(p.acesso_ate) - new Date(p.acesso_de)) / 864e5));
    const pct = Math.min(100, Math.max(4, Math.round(((total - p.dias) / total) * 100)));
    return `<div class="ct-passe ativo"><div class="ct-passe-t"><span class="pilula ok">${ic('check')}${t('Activo')}</span><b>${nomePlano(p.plano)}</b></div>
      <div class="ct-passe-n"><strong>${p.dias}</strong><span>${t(p.dias === 1 ? 'día restante' : 'días restantes')}</span></div>
      <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${t('Días usados del pase')}"><i style="width:${pct}%;background:linear-gradient(90deg,var(--a-pri),var(--a-sec))"></i></div>
      <small>${t('Válido hasta el {d} a las 23:59 (hora de Brasilia).', { d: dataLonga(p.acesso_ate) })}</small></div>`;
  }
  if (p.estado === 'futuro') return `<div class="ct-passe"><div class="ct-passe-t"><span class="pilula fut">${ic('calendario')}${t('Empieza pronto')}</span><b>${nomePlano(p.plano)}</b></div><small>${t('Tu acceso empieza el {d} a las 0:00 (hora de Brasilia) y va hasta el {a}.', { d: dataLonga(p.acesso_de), a: dataLonga(p.acesso_ate) })}</small></div>`;
  if (p.estado === 'indisponivel') return `<div class="ct-passe"><small>${t('El estado del pase todavía no está disponible.')}</small></div>`;
  return `<div class="ct-passe sem"><b>${t(p.estado === 'vencido' ? 'Tu pase terminó' : 'Sin pase activo')}</b><small>${t('Con el pase ves todo en vivo: tránsito, playas, clima y avisos.')}</small>${link('/pase', `${t('Ver pases')}${ic('seta')}`, 'btn-sec')}</div>`;
}

export const minhaConta = {
  classe: 'tela-cuenta', semEstado: true, formulario: true, usaConta: true,
  render() {
    if (!conta.pronta) return `${cab(t('Mi cuenta'))}<div class="carregando">${ic('atualizar')}<span>${t('Cargando…')}</span></div>`;
    if (!conta.usuario) return `${cab(t('Mi cuenta'))}<div class="pf"><div class="pv-card vidro destaque"><b>${t('Entrá a tu cuenta')}</b><p>${t('Con el e-mail de la compra y tu contraseña.')}</p>${link('/entrar?volver=/cuenta', `${t('Entrar')}${ic('seta')}`, 'btn-pri')}</div></div>`;
    const u = conta.usuario;
    const sec = (id, icone, titulo, sub, corpo, perigo = false) => `<details class="ct-sec vidro${perigo ? ' perigo' : ''}" data-sec="${id}"><summary>${icone}<span><b>${titulo}</b><small>${sub}</small></span>${ic('seta', 'seta')}</summary><div class="ct-sec-c">${corpo}</div></details>`;
    const palavra = t('ELIMINAR');
    return `${cab(t('Mi cuenta'))}
      <div class="pf ct-cuenta">
        <div class="ct-eu vidro"><span class="ct-avatar" aria-hidden="true">${esc((u.email || '?')[0].toUpperCase())}</span><span><small>${t('Entraste como')}</small><b>${esc(u.email)}</b></span></div>
        ${cartaoPasse()}
        <div class="pf-g"><h2>${t('Más de SC Explorer')}</h2>
          ${link('/guias-premium', `${ic('sacola')}<span><b>${t('Guías premium')}</b><small>${t('Guías extra para el viaje, en tu idioma')}</small></span>${ic('seta', 'seta')}`, 'ct-atalho vidro')}
          ${link('/?tutorial=1', `${ic('info')}<span><b>${t('Ver tutorial')}</b><small>${t('Un recorrido rápido por la app')}</small></span>${ic('seta', 'seta')}`, 'ct-atalho vidro')}
          <a class="ct-atalho vidro" href="${INSTAGRAM}" target="_blank" rel="noopener">${ic('camera')}<span><b>@app.sc.explorer</b><small>${t('Seguinos en Instagram')}</small></span>${ic('externo', 'seta')}</a>
        </div>
        <div class="pf-g"><h2>${t('Seguridad')}</h2>
        ${sec('senha', CADEADO,t('Cambiar contraseña'), t('Pide la actual'), `<form class="ct-form" novalidate data-f="senha">${alerta()}
          <input type="email" name="usuario" autocomplete="username" value="${esc(u.email)}" hidden>
          ${campo({ id: 'atual', rot: t('Contraseña actual'), tipo: 'password', ac: 'current-password', icone: 'senha', senha: true })}
          ${campo({ id: 'nova', rot: t('Contraseña nueva'), tipo: 'password', ac: 'new-password', icone: 'senha', senha: true, forca: true })}
          ${campo({ id: 'conf', rot: t('Repetí la contraseña'), tipo: 'password', ac: 'new-password', icone: 'senha', senha: true })}
          ${botao(t('Guardar contraseña'))}</form>`)}
        ${sec('email', ic('globo'), t('Cambiar e-mail'), esc(u.email), `<form class="ct-form" novalidate data-f="email">${alerta()}
          ${campo({ id: 'novoEmail', rot: t('E-mail nuevo'), tipo: 'email', ac: 'email', im: 'email', icone: 'email', ajuda: t('Te mandamos un enlace a cada dirección: confirmá en las dos. Tu pase sigue con vos.') })}
          ${botao(t('Mandar confirmación'))}</form>`)}
        ${sec('disp', ic('celular'), t('Celulares conectados'), t('Hasta 4 a la vez'), `<div data-disp-lista class="ct-disp-lista"><div class="carregando mini">${ic('atualizar')}</div></div>
          <div class="ct-form">${alerta()}<button type="button" class="btn-sec" data-todos>${t('Salir de todos los celulares')}</button>
          <p class="ct-ajuda">${t('Cierra la sesión en todos, incluido este. Después cada uno entra de nuevo con la contraseña.')}</p></div>`)}
        </div>
        <div class="pf-l vidro">
          ${link('/soporte', `${ic('info')}<span>${t('Central de ayuda')}</span><em>${ic('seta', 'seta')}</em>`, 'pf-r')}
          <button type="button" class="pf-r" data-sair>${ic('voltar')}<span>${t('Salir de la cuenta')}</span><em></em></button>
        </div>
        ${sec('excluir', ic('alerta'), t('Eliminar cuenta'), t('Para siempre, no se puede deshacer'), `<form class="ct-form" novalidate data-f="excluir">
          <div class="ct-alerta aviso" role="note">${t('Se borran tu cuenta, tus celulares conectados y tus avisos. El pase deja de funcionar en todos los celulares de tu grupo. El registro del pago queda guardado como exige la ley.')}</div>
          <p class="ct-ajuda">${t('Para pedir que borremos también los datos de la compra, mirá')} <a href="${urlEliminarDatos()}" rel="noopener">${t('cómo eliminar tus datos')}</a>.</p>
          ${alerta()}
          ${campo({ id: 'senhaEx', rot: t('Tu contraseña'), tipo: 'password', ac: 'current-password', icone: 'senha', senha: true })}
          ${campo({ id: 'palavra', rot: t('Escribí {p} para confirmar', { p: `<b>${palavra}</b>` }), ac: 'off', extra: `data-palavra="${esc(palavra)}" autocapitalize="characters"` })}
          ${botao(t('Eliminar mi cuenta'), 'disabled data-btn-excluir', 'btn-perigo')}</form>`, true)}
        <p class="rodape-m">${t('Tu cuenta: {e}', { e: esc(u.email) })}</p>
      </div>`;
  },
  async depois(main) {
    const raiz = main.querySelector('.ct-cuenta'); if (!raiz) return;
    raiz.querySelector('[data-sair]').addEventListener('click', async () => { await sair({ motivo: 'saiu' }); irPara('/entrar?msg=saiu'); });

    const fs = raiz.querySelector('[data-f="senha"]'), a = ligarForm(fs, { email: () => conta.usuario?.email || '' });
    fs.addEventListener('submit', async (e) => {
      e.preventDefault();
      const atual = a.valor('atual'), nova = a.valor('nova'), conf = a.valor('conf');
      if (!atual) { a.erroCampo('atual', t('Escribí tu contraseña actual.')); a.focar('atual'); return; }
      if (!forcaSenha(nova, conta.usuario.email).ok) { a.erroCampo('nova', t('La contraseña es muy débil. Usá 8 caracteres o más, con letras y números.')); a.focar('nova'); return; }
      if (nova !== conf) { a.erroCampo('conf', t('Las contraseñas no coinciden.')); a.focar('conf'); return; }
      a.alerta(''); a.ocupado(true);
      const r = await trocarSenha(atual, nova);
      a.ocupado(false);
      if (r.erro) { if (r.campo === 'atual') { a.erroCampo('atual', t(r.erro)); a.focar('atual'); } else a.alerta(t(r.erro)); return; }
      fs.reset(); fs.querySelectorAll('[data-forca]').forEach((m) => { m.dataset.nivel = '0'; });
      a.alerta(t('Listo: tu contraseña nueva ya vale en todos los celulares.'), 'ok');
    });

    const fe = raiz.querySelector('[data-f="email"]'), b = ligarForm(fe);
    fe.addEventListener('submit', async (e) => {
      e.preventDefault();
      const novo = b.valor('novoEmail').trim();
      if (!EMAIL_OK(novo)) { b.erroCampo('novoEmail', t(novo ? 'Ese e-mail no parece válido. Revisalo.' : 'Escribí tu e-mail.')); b.focar('novoEmail'); return; }
      if (novo.toLowerCase() === conta.usuario.email) { b.erroCampo('novoEmail', t('Ese ya es tu e-mail.')); return; }
      b.ocupado(true);
      const r = await trocarEmail(novo);
      b.ocupado(false);
      if (r.erro) { b.alerta(t(r.erro)); return; }
      fe.reset();
      b.alerta(t('Listo: abrí el enlace que mandamos a {n} y a tu e-mail actual para terminar el cambio.', { n: novo }), 'ok');
    });

    const fx = raiz.querySelector('[data-f="excluir"]'), x = ligarForm(fx);
    const bx = fx.querySelector('[data-btn-excluir]'), pal = fx.querySelector('#palavra');
    const conferir = () => { bx.disabled = !(pal.value.trim().toUpperCase() === pal.dataset.palavra && x.valor('senhaEx')); };
    fx.addEventListener('input', conferir);
    fx.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (bx.disabled) return;
      x.ocupado(true);
      const r = await excluirConta(x.valor('senhaEx'));
      x.ocupado(false); conferir();
      if (r.erro) { if (r.campo === 'senha') { x.erroCampo('senhaEx', t(r.erro)); x.focar('senhaEx'); } else x.alerta(t(r.erro)); return; }
      irPara('/entrar?msg=excluida');
    });

    // aparelhos (assíncrono)
    const lista = raiz.querySelector('[data-disp-lista]');
    const desenhar = async () => {
      let itens = [];
      try { itens = await listarAparelhos(); } catch { lista.innerHTML = `<p class="ct-ajuda">${t('Sin conexión. Revisá tu internet y probá de nuevo.')}</p>`; return; }
      if (!itens.length) { lista.innerHTML = `<p class="ct-ajuda">${t('La lista de celulares todavía no está disponible.')}</p>`; return; }
      lista.innerHTML = itens.map((d) => `<div class="ct-disp-l"><span class="ct-disp-i">${ic('celular')}</span><span class="ct-disp-t"><b>${esc(d.nome || t('Celular'))}${d.atual ? ` <em>${t('Este celular')}</em>` : ''}</b><small>${t('último uso {d}', { d: dataLonga(d.visto_em) })}</small></span>
        ${d.atual ? '' : `<button type="button" class="btn-sec mini" data-desc="${esc(d.id)}" aria-label="${t('Desconectar {n}', { n: esc(d.nome) })}">${t('Desconectar')}</button>`}</div>`).join('')
        + `<p class="ct-ajuda">${t('{n} de 4 celulares', { n: itens.length })}</p>`;
    };
    lista.addEventListener('click', async (e) => {
      const bt = e.target.closest('[data-desc]'); if (!bt) return;
      bt.disabled = true; bt.textContent = t('Desconectando…');
      await desconectarAparelho(bt.dataset.desc); desenhar();
    });
    const det = raiz.querySelector('[data-sec="disp"]');
    det.addEventListener('toggle', () => { if (det.open) desenhar(); }, { once: true });
    const todos = raiz.querySelector('[data-todos]');
    todos.addEventListener('click', async () => {
      if (todos.dataset.confirmar !== '1') { todos.dataset.confirmar = '1'; todos.textContent = t('Tocá de nuevo para confirmar'); todos.classList.add('perigo'); return; }
      todos.disabled = true;
      await sair({ motivo: 'todos', todos: true });
      irPara('/entrar?msg=todos');
    });
  },
};
