// Central de ajuda: recebe a mensagem do app e manda por e-mail (Resend) para SUPORTE_EMAIL_DESTINO, com
// reply-to no e-mail da pessoa; e responde a ela com "recebemos sua mensagem".
// O domínio scexplorer.online NÃO recebe e-mail (sem MX): o destino é o e-mail do dono, na variável.
// Proteções: origem, honeypot (campo "sitio" escondido), tempo mínimo de preenchimento, validação e limite
// (3 por 10 min e 10 por dia por visitante: tabela suporte_envios da migration 005; sem ela, limite em memória).
// A resposta automática só repete a mensagem quando o e-mail é o da conta logada (senão vira cópia para terceiros).
import { resposta, supabase, origemOk, quem, usuarioDoToken } from './_lib/base.mjs';
import { casca, p, h1, caixa, nota, enviarEmail, escHtml, APP_URL, SUPORTE } from './_lib/email.mjs';

export const ASSUNTOS = ['pase', 'cuenta', 'avisos', 'datos', 'instalar', 'otro'];
const NOME_ASSUNTO = {
  pase: { es: 'Pase y pago', pt: 'Passe e pagamento', en: 'Pass & payment' },
  cuenta: { es: 'Cuenta y acceso', pt: 'Conta e acesso', en: 'Account & sign-in' },
  avisos: { es: 'Avisos en el celular', pt: 'Avisos no celular', en: 'Phone alerts' },
  datos: { es: 'Datos de la app', pt: 'Dados do app', en: 'App data' },
  instalar: { es: 'Instalar la app', pt: 'Instalar o app', en: 'Installing the app' },
  otro: { es: 'Otro tema', pt: 'Outro assunto', en: 'Something else' },
};
const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[^\s@<>"]{2,}$/;
const TECNICO = ['versao', 'aparelho', 'idioma', 'instalado', 'push', 'tela', 'conta'];
const memoria = new Map(); // reserva do limite quando a tabela não existe (por instância)

const R = {
  es: { assunto: 'Recibimos tu mensaje · SC Explorer', titulo: 'Recibimos tu mensaje', txt: 'Gracias por escribirnos. Te respondemos a este e-mail lo antes posible.', proto: 'Número de atención', tema: 'Tema', copia: 'Tu mensaje', nota: 'Si querés sumar algo, mandá otro mensaje desde la central de ayuda de la app con este número de atención.', rod: 'Central de ayuda de SC Explorer · app.scexplorer.online' },
  pt: { assunto: 'Recebemos sua mensagem · SC Explorer', titulo: 'Recebemos sua mensagem', txt: 'Obrigado por escrever. Respondemos neste e-mail o quanto antes.', proto: 'Número de atendimento', tema: 'Assunto', copia: 'Sua mensagem', nota: 'Se quiser acrescentar algo, mande outra mensagem pela central de ajuda do app com este número de atendimento.', rod: 'Central de ajuda do SC Explorer · app.scexplorer.online' },
  en: { assunto: 'We got your message · SC Explorer', titulo: 'We got your message', txt: 'Thanks for writing. We will reply to this e-mail as soon as we can.', proto: 'Ticket number', tema: 'Topic', copia: 'Your message', nota: 'To add anything, send another message from the help center in the app with this ticket number.', rod: 'SC Explorer help center · app.scexplorer.online' },
};

export const protocolo = () => `SCE-${Date.now().toString(36).toUpperCase().slice(-5)}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

async function dentroDoLimite(db, q) {
  const dez = new Date(Date.now() - 10 * 6e4).toISOString(), dia = new Date(Date.now() - 864e5).toISOString();
  if (db) {
    try {
      const l = await db(`suporte_envios?select=em&quem=eq.${q}&em=gte.${dia}&limit=20`);
      if (l.length >= 10 || l.filter((x) => x.em >= dez).length >= 3) return false;
      await db('suporte_envios', { method: 'POST', body: { quem: q }, prefer: 'return=minimal' });
      return true;
    } catch (e) { if (!/suporte_envios|PGRST205|42P01/.test(String(e.message))) throw e; }
  }
  const agora = Date.now(), l = (memoria.get(q) || []).filter((t) => agora - t < 864e5);
  if (l.length >= 10 || l.filter((t) => agora - t < 10 * 6e4).length >= 3) return false;
  memoria.set(q, [...l, agora]);
  return true;
}

// A Vercel chama POST(req, contexto): o 2º argumento NÃO é o ambiente, então o export só repassa o pedido.
export const POST = (req) => tratarSuporte(req);

export async function tratarSuporte(req, E = process.env) {
  if (!origemOk(req)) return resposta(403, { erro: 'origem' });
  const destino = (E.SUPORTE_EMAIL_DESTINO || '').trim() || SUPORTE; // caixa do Resend Inboxes (MX no ar desde 07/12)
  if (!(E.RESEND_API_KEY || '').trim() || !EMAIL.test(destino)) return resposta(503, { erro: 'suporte não configurado' });
  let b;
  try { b = await req.json(); } catch { return resposta(400, { erro: 'json' }); }
  const prot = protocolo();
  // robô: campo escondido preenchido ou formulário enviado rápido demais → finge que deu certo e não manda nada
  if (String(b?.sitio || '').trim() || (Number.isFinite(b?.ms) && b.ms < 2500)) return resposta(200, { ok: true, protocolo: prot });

  const email = String(b?.email || '').trim().toLowerCase();
  const assunto = String(b?.assunto || '');
  const mensagem = String(b?.mensagem || '').replace(/\r\n/g, '\n').trim();
  const idioma = ['es', 'pt', 'en'].includes(b?.idioma) ? b.idioma : 'es';
  if (!EMAIL.test(email) || email.length > 200) return resposta(400, { erro: 'email' });
  if (!ASSUNTOS.includes(assunto)) return resposta(400, { erro: 'assunto' });
  if (mensagem.length < 10 || mensagem.length > 4000) return resposta(400, { erro: 'mensagem' });
  const tec = Object.fromEntries(TECNICO.filter((k) => b?.tecnico?.[k] != null).map((k) => [k, String(b.tecnico[k]).slice(0, 120)]));

  if (!(await dentroDoLimite(supabase(E), quem(req)))) return resposta(429, { erro: 'limite' });
  const u = req.headers.get('authorization') ? await usuarioDoToken(req, E) : null;
  const daConta = !!u?.email && u.email.toLowerCase() === email;

  const nomeTema = NOME_ASSUNTO[assunto];
  const htmlEquipe = casca({
    lang: 'pt-BR', preheader: `${nomeTema.pt} · ${email}`,
    conteudo: [
      h1(`Suporte · ${escHtml(nomeTema.pt)}`),
      caixa([['Protocolo', prot, true], ['De', `${escHtml(email)}${daConta ? ' (conta logada, e-mail confirmado)' : ' (não logado: e-mail digitado)'}`], ['Idioma', idioma]]),
      p(escHtml(mensagem).replace(/\n/g, '<br>')),
      nota(`<b>Dados técnicos</b><br>${Object.entries(tec).map(([k, v]) => `${k}: ${escHtml(v)}`).join('<br>') || '—'}`),
      nota('Responder este e-mail responde direto para a pessoa (reply-to).'),
    ].join('\n'),
    rodape: 'SC Explorer · central de ajuda do app',
  });
  const equipe = await enviarEmail({ para: destino, assunto: `[SC Explorer · ${nomeTema.pt}] ${prot}`, html: htmlEquipe, texto: `${prot}\nDe: ${email}\n\n${mensagem}\n\n${JSON.stringify(tec)}`, responderPara: email }, E);
  if (!equipe.ok) { console.error('suporte: envio à equipe falhou', equipe.motivo); return resposta(502, { erro: 'envio' }); }

  const k = R[idioma];
  const htmlPessoa = casca({
    lang: idioma === 'es' ? 'es-AR' : idioma === 'pt' ? 'pt-BR' : 'en', preheader: k.txt,
    conteudo: [h1(k.titulo), p(k.txt), caixa([[k.proto, prot, true], [k.tema, escHtml(nomeTema[idioma])]]),
      daConta ? `${p(`<b>${k.copia}</b>`)}${p(escHtml(mensagem).replace(/\n/g, '<br>'))}` : '', nota(k.nota)].join('\n'),
    rodape: k.rod.replace('app.scexplorer.online', `<a href="${APP_URL}" style="color:#5F7286;">app.scexplorer.online</a>`),
  });
  const pessoa = await enviarEmail({ para: email, assunto: k.assunto, html: htmlPessoa, texto: `${k.titulo}\n\n${k.txt}\n\n${k.proto}: ${prot}` }, E); // reply-to = soporte@ (padrão de enviarEmail): a resposta da pessoa cai na caixa do suporte
  if (!pessoa.ok) console.error('suporte: resposta automática falhou', pessoa.motivo);
  return resposta(200, { ok: true, protocolo: prot, copia: pessoa.ok });
}
