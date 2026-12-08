// E-mails do SC Explorer: casca HTML com a marca (tabelas + CSS inline, funciona no Gmail, Outlook e Apple Mail)
// e envio pela API do Resend. A MESMA casca gera os modelos do Supabase (scripts/gerar-modelos-email.mjs) e é
// copiada na landing (lib/email.mjs do scexplorer-site) para o e-mail de boas-vindas da compra.
// Sem RESEND_API_KEY o envio não acontece (devolve { ok: false, motivo: 'sem-chave' }); nada de chave no código.

export const REMETENTE = 'SC Explorer <hola@scexplorer.online>';
// Caixa que RECEBE (Resend Inboxes, MX no ar desde 07/12): destino do suporte e reply-to padrão dos e-mails do app.
export const SUPORTE = 'soporte@scexplorer.online';
export const APP_URL = 'https://app.scexplorer.online';

export const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const FONTE = "'Plus Jakarta Sans','Segoe UI',Helvetica,Arial,sans-serif";
const TEXTO = "Inter,'Segoe UI',Helvetica,Arial,sans-serif";

// Parágrafo, título e nota (estilos inline repetidos porque clientes de e-mail ignoram <style>)
export const p = (html) => `<p style="margin:0 0 16px;font:400 15px/1.6 ${TEXTO};color:#1E3247;">${html}</p>`;
export const h1 = (html) => `<h1 style="margin:0 0 14px;font:800 24px/1.25 ${FONTE};letter-spacing:-0.02em;color:#0A1B2E;">${html}</h1>`;
export const nota = (html) => `<p style="margin:18px 0 0;font:400 13px/1.55 ${TEXTO};color:#5F7286;">${html}</p>`;

// Botão "à prova de bala" (tabela + link; o Outlook respeita a cor de fundo da célula)
export const botao = (texto, url) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 6px;">
  <tr><td align="center" bgcolor="#1FE0BE" style="border-radius:14px;background:#1FE0BE;background-image:linear-gradient(90deg,#1FE0BE,#46C2FF);">
    <a href="${url}" target="_blank" style="display:inline-block;padding:15px 28px;font:800 16px/1 ${FONTE};color:#03201C;text-decoration:none;border-radius:14px;">${texto}&nbsp;&rarr;</a>
  </td></tr>
</table>`;

// Caixa de destaque (senha provisória, protocolo, dados do passe)
export const caixa = (linhas) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px;border-collapse:separate;">
  <tr><td style="padding:16px 18px;background:#F0FAF8;border:1px solid #BDEDE3;border-radius:14px;">
    ${linhas.map(([rot, val, mono]) => `<p style="margin:0 0 2px;font:700 11px/1.4 ${TEXTO};letter-spacing:0.08em;text-transform:uppercase;color:#43586D;">${rot}</p>
    <p style="margin:0 0 12px;font:${mono ? `700 22px/1.3 'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;letter-spacing:0.06em` : `700 16px/1.4 ${TEXTO}`};color:#0A1B2E;word-break:break-all;">${val}</p>`).join('')}
  </td></tr>
</table>`;

// Lista curta com marcador (passos de instalação, etc.)
export const lista = (itens) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">
  ${itens.map((x) => `<tr><td width="22" valign="top" style="padding:2px 0 8px;font:700 15px/1.5 ${TEXTO};color:#0B9C86;">&#8226;</td><td style="padding:2px 0 8px;font:400 14px/1.55 ${TEXTO};color:#1E3247;">${x}</td></tr>`).join('')}
</table>`;

/**
 * Casca completa. `conteudo` é HTML já montado com p(), h1(), botao(), caixa(), lista(), nota().
 * `preheader` é o resumo que aparece na caixa de entrada; `rodape` vai fora do cartão.
 */
export function casca({ lang = 'es', titulo = 'SC Explorer', preheader = '', conteudo, rodape = '' }) {
  return `<!DOCTYPE html>
<html lang="${lang}" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${titulo}</title>
</head>
<body style="margin:0;padding:0;background:#E9EEF3;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${preheader}&#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#E9EEF3" style="background:#E9EEF3;">
  <tr><td align="center" style="padding:28px 12px 36px;">
    <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;">
      <tr><td bgcolor="#050D18" style="background:#050D18;background-image:linear-gradient(160deg,#0B2A3F 0%,#050D18 70%);border-radius:20px 20px 0 0;padding:26px 30px 22px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td valign="middle" style="padding-right:12px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="40" height="40" align="center" valign="middle" bgcolor="#1FE0BE" style="width:40px;height:40px;border-radius:12px;background:#1FE0BE;background-image:linear-gradient(135deg,#7AF5DF,#1FE0BE 50%,#46C2FF);font:800 15px/40px ${FONTE};color:#03201C;">SC</td></tr></table></td>
          <td valign="middle"><p style="margin:0;font:800 21px/1.1 ${FONTE};letter-spacing:-0.02em;color:#FFFFFF;"><span style="color:#1FE0BE;">SC</span> Explorer</p>
            <p style="margin:3px 0 0;font:500 12px/1.3 ${TEXTO};letter-spacing:0.06em;color:#B3C4D6;">Florianópolis &middot; Litoral SC</p></td>
        </tr></table>
      </td></tr>
      <tr><td height="4" bgcolor="#1FE0BE" style="height:4px;line-height:4px;font-size:0;background:#1FE0BE;background-image:linear-gradient(90deg,#1FE0BE,#46C2FF,#FFD166);">&nbsp;</td></tr>
      <tr><td bgcolor="#FFFFFF" style="background:#FFFFFF;border-radius:0 0 20px 20px;padding:32px 30px 30px;">
        ${conteudo}
      </td></tr>
      <tr><td align="center" style="padding:20px 18px 0;font:400 12px/1.6 ${TEXTO};color:#5F7286;">
        ${rodape}
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

// Envio pelo Resend (https://resend.com/docs/api-reference/emails/send-email). Nunca lança: devolve o resultado.
export async function enviarEmail({ para, assunto, html, texto, responderPara = SUPORTE }, E = process.env) {
  const chave = (E.RESEND_API_KEY || '').trim();
  if (!chave) return { ok: false, motivo: 'sem-chave' };
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(10000),
      headers: { authorization: `Bearer ${chave}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: REMETENTE, to: [para], subject: assunto, html, ...(texto ? { text: texto } : {}), ...(responderPara ? { reply_to: responderPara } : {}) }),
    });
    if (!r.ok) return { ok: false, motivo: `resend ${r.status}: ${(await r.text()).slice(0, 160)}` };
    const j = await r.json().catch(() => ({}));
    return { ok: true, id: j.id || null };
  } catch (e) {
    return { ok: false, motivo: `rede: ${e.message}` };
  }
}
