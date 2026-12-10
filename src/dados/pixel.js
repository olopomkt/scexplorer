// Meta Pixel do app (mesmo ID da landing: VITE_META_PIXEL_ID na Vercel do app). Sem ID, nada carrega.
// O app NÃO rastreia navegação: o pixel só sobe na volta do pagamento de um guia (/#loja?ok=<id>&sid=<sessão>) para
// mandar o Purchase com eventID = id da sessão do Stripe, o MESMO event_id do Purchase que o webhook da landing manda
// pela API de Conversões (a Meta conta uma compra só). Cada sessão dispara uma vez só neste aparelho.
// No checkout vão os cookies _fbp/_fbc (domínio .scexplorer.online, gravados pela landing) e o fbclid: o servidor
// da landing valida e descarta o que não serve (lib/checkout.mjs → rastreioDoPedido).
const ID = String(import.meta.env.VITE_META_PIXEL_ID || '').trim();
const CHAVE_SIDS = 'sce-pixel-sids';
const nestaAba = new Set();
const SID_OK =/^cs_(?:test|live)_[A-Za-z0-9]{10,200}$/;
export const sidValido = (sid) => SID_OK.test(String(sid || ''));

function carregar() {
  if (!ID) return false;
  if (!window.fbq) {
    const fbq = function (...args) { fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args); };
    fbq.push = fbq; fbq.loaded = true; fbq.version = '2.0'; fbq.queue = [];
    window.fbq = fbq; if (!window._fbq) window._fbq = fbq;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
    window.fbq('init', ID);
  }
  return true;
}

// Purchase da volta do checkout. Devolve true se disparou agora.
export function compraConcluida({ sid, id, usd, moeda = 'USD' }) { // usd = valor na moeda (US$ ou R$, dados/moeda.js)
  if (!ID || !sidValido(sid) || nestaAba.has(sid)) return false;
  let ja = [];
  try { ja = JSON.parse(localStorage.getItem(CHAVE_SIDS) || '[]'); } catch { /* modo privado */ }
  if (ja.includes(sid)) return false;
  if (!carregar()) return false;
  nestaAba.add(sid); // a ficha se redesenha várias vezes; sem localStorage (modo privado) isto segura o repetido
  window.fbq('track', 'Purchase', { value: usd, currency: moeda === 'BRL' ? 'BRL' : 'USD', content_ids: [id], content_type: 'product' }, { eventID: sid });
  try { localStorage.setItem(CHAVE_SIDS, JSON.stringify([...ja, sid].slice(-20))); } catch { /* modo privado */ }
  return true;
}

const cookie = (nome) => (document.cookie.match(new RegExp(`(?:^|; )${nome}=([^;]*)`)) || [])[1] || '';
export function dadosDeRastreio() {
  let fbclid = '';
  try {
    const g = JSON.parse(localStorage.getItem('sce-fbclid') || 'null');
    if (g && Date.now() - g.em < 90 * 864e5) fbclid = g.f;
  } catch { /* modo privado */ }
  const fora = (s) => { try { return decodeURIComponent(s); } catch { return ''; } };
  return { fbc: fora(cookie('_fbc')), fbp: fora(cookie('_fbp')), fbclid, url: `${location.origin}${location.pathname}` };
}
