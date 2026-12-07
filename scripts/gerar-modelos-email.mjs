// Gera os modelos de e-mail do Supabase Auth (supabase/templates/*.html) com a casca da marca (api/_lib/email.mjs).
// Uso: node scripts/gerar-modelos-email.mjs   → depois copiar cada arquivo no painel (ver supabase/templates/LEIA-ME.md).
//
// Idioma: o corpo escolhe es / pt / en pelo user_metadata.idioma da pessoa ({{ .Data.idioma }}, gravado na compra
// e sempre que ela troca o idioma no app). Sem idioma, vai em espanhol rioplatense (público principal).
// Links: {{ .SiteURL }}/verificar?token_hash={{ .TokenHash }}&type=… → o app confirma com verifyOtp() só quando a
// pessoa abre a página (robô de antivírus que "clica" no link não queima o token) e funciona em outro aparelho.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { casca, p, h1, botao, nota } from '../api/_lib/email.mjs';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'templates');
mkdirSync(pasta, { recursive: true });

// Texto por idioma em Go template. $l é definido no começo do arquivo.
const L = (es, pt, en) => `{{ if eq $l "pt" }}${pt}{{ else if eq $l "en" }}${en}{{ else }}${es}{{ end }}`;
const INICIO = '{{- $l := or .Data.idioma "es" -}}\n';
const link = (tipo) => `{{ .SiteURL }}/verificar?token_hash={{ .TokenHash }}&amp;type=${tipo}`;
const rodape = L(
  'Recibiste este e-mail porque alguien usó esta dirección en SC Explorer.<br>Guía de bolsillo para Florianópolis · app.scexplorer.online',
  'Você recebeu este e-mail porque alguém usou este endereço no SC Explorer.<br>Guia de bolso para Florianópolis · app.scexplorer.online',
  'You got this e-mail because someone used this address on SC Explorer.<br>Pocket guide to Florianópolis · app.scexplorer.online',
);
const umaHora = L('El enlace vale por 1 hora y funciona una sola vez.', 'O link vale por 1 hora e funciona uma vez só.', 'The link is valid for 1 hour and works only once.');
const naoFoiVoce = L('Si no fuiste vos, ignorá este e-mail: no cambia nada en tu cuenta.', 'Se não foi você, ignore este e-mail: nada muda na sua conta.', "If it wasn't you, just ignore this e-mail: nothing changes in your account.");

const MODELOS = {
  'redefinir-senha': {
    pre: L('Tocá el botón para crear una contraseña nueva.', 'Toque no botão para criar uma senha nova.', 'Tap the button to create a new password.'),
    corpo: [
      h1(L('Creá una contraseña nueva', 'Crie uma senha nova', 'Create a new password')),
      p(L('Recibimos un pedido para cambiar la contraseña de tu cuenta de SC Explorer (<b>{{ .Email }}</b>). Tocá el botón y elegí una nueva.',
        'Recebemos um pedido para trocar a senha da sua conta do SC Explorer (<b>{{ .Email }}</b>). Toque no botão e escolha uma nova.',
        'We got a request to change the password of your SC Explorer account (<b>{{ .Email }}</b>). Tap the button and choose a new one.')),
      botao(L('Crear contraseña nueva', 'Criar senha nova', 'Create new password'), link('recovery')),
      nota(`${umaHora} ${L('Si no pediste el cambio, ignorá este e-mail: tu contraseña sigue igual.', 'Se você não pediu a troca, ignore este e-mail: sua senha continua a mesma.', "If you didn't ask for it, ignore this e-mail: your password stays the same.")}`),
    ],
  },
  'trocar-email': {
    pre: L('Confirmá el nuevo e-mail de tu cuenta.', 'Confirme o novo e-mail da sua conta.', 'Confirm the new e-mail for your account.'),
    corpo: [
      h1(L('Confirmá el cambio de e-mail', 'Confirme a troca de e-mail', 'Confirm your e-mail change')),
      p(L('Pediste cambiar el e-mail de tu cuenta de SC Explorer de <b>{{ .Email }}</b> a <b>{{ .NewEmail }}</b>.',
        'Você pediu para trocar o e-mail da sua conta do SC Explorer de <b>{{ .Email }}</b> para <b>{{ .NewEmail }}</b>.',
        'You asked to change your SC Explorer account e-mail from <b>{{ .Email }}</b> to <b>{{ .NewEmail }}</b>.')),
      p(L('Por seguridad mandamos un enlace a cada dirección: confirmá en las dos para terminar. Tu pase sigue con vos.',
        'Por segurança, mandamos um link para cada endereço: confirme nos dois para concluir. Seu passe continua com você.',
        'For security we sent a link to each address: confirm on both to finish. Your pass stays with you.')),
      botao(L('Confirmar e-mail', 'Confirmar e-mail', 'Confirm e-mail'), link('email_change')),
      nota(`${umaHora} ${naoFoiVoce}`),
    ],
  },
  'confirmar-cadastro': {
    pre: L('Confirmá tu e-mail para usar SC Explorer.', 'Confirme seu e-mail para usar o SC Explorer.', 'Confirm your e-mail to use SC Explorer.'),
    corpo: [
      h1(L('Confirmá tu e-mail', 'Confirme seu e-mail', 'Confirm your e-mail')),
      p(L('Falta un paso para activar tu cuenta de SC Explorer (<b>{{ .Email }}</b>).', 'Falta um passo para ativar sua conta do SC Explorer (<b>{{ .Email }}</b>).', 'One step left to activate your SC Explorer account (<b>{{ .Email }}</b>).')),
      botao(L('Confirmar e-mail', 'Confirmar e-mail', 'Confirm e-mail'), link('signup')),
      nota(`${umaHora} ${naoFoiVoce}`),
    ],
  },
  'link-magico': {
    pre: L('Tu enlace para entrar en SC Explorer.', 'Seu link para entrar no SC Explorer.', 'Your link to sign in to SC Explorer.'),
    corpo: [
      h1(L('Tu enlace para entrar', 'Seu link para entrar', 'Your sign-in link')),
      p(L('Tocá el botón para entrar en SC Explorer con <b>{{ .Email }}</b>, sin contraseña.', 'Toque no botão para entrar no SC Explorer com <b>{{ .Email }}</b>, sem senha.', 'Tap the button to sign in to SC Explorer as <b>{{ .Email }}</b>, no password needed.')),
      botao(L('Entrar en SC Explorer', 'Entrar no SC Explorer', 'Sign in to SC Explorer'), link('magiclink')),
      nota(`${umaHora} ${naoFoiVoce}`),
    ],
  },
};

for (const [nome, m] of Object.entries(MODELOS)) {
  const html = INICIO + casca({ lang: '{{ $l }}', titulo: 'SC Explorer', preheader: m.pre, conteudo: m.corpo.join('\n'), rodape });
  writeFileSync(join(pasta, `${nome}.html`), html);
  console.log(`supabase/templates/${nome}.html (${(html.length / 1024).toFixed(1)} KB)`);
}
