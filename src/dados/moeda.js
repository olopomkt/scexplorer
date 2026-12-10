// Moeda da loja de guias (09/12). Quem decide é a LANDING: GET www.scexplorer.online/api/precos?lang=<idioma> devolve
// { moeda: 'brl'|'usd', extras: { id: centavos } }, a mesma regra que o /api/checkout-extra usa para cobrar.
// Regra do turista (dono, 09/12): R$ só com IP do Brasil E app em português (guia R$ 37 / R$ 47, pack R$ 147); IP do
// Brasil em es/en = US$; fora do Brasil = US$ (produtos.js). Em es/en nem pergunta (a resposta seria US$).
// Falhou = fica em US$, que é o que o checkout cobra de quem está fora do Brasil. Ao chegar a resposta em R$, a tela se
// redesenha (evento 'sce-conta').
export const PRECOS_URL = 'https://www.scexplorer.online/api/precos';
const precosPt = { moeda: 'usd', extras: null }; // resposta do servidor para o app em pt (o IP não muda ao trocar de idioma)
let pedido = null;

// Promessa resolvida quando a moeda do idioma `lang` está conhecida.
export function carregarMoedaLoja(lang) {
  if (lang !== 'pt') return Promise.resolve();
  if (pedido) return pedido;
  pedido = fetch(`${PRECOS_URL}?lang=pt`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (d?.moeda === 'brl' && d.extras && typeof d.extras === 'object') {
        Object.assign(precosPt, { moeda: 'brl', extras: d.extras });
        window.dispatchEvent(new CustomEvent('sce-conta'));
      }
    })
    .catch(() => {});
  return pedido;
}

// Moeda da loja no idioma atual: R$ só em pt e só se o servidor disse R$.
const emReais = (lang) => lang === 'pt' && precosPt.moeda === 'brl';

const reais = (centavos, lang) => {
  const c = Math.round(centavos), i = Math.floor(c / 100), r = c % 100;
  return `R$ ${r ? `${i}${lang === 'en' ? '.' : ','}${String(r).padStart(2, '0')}` : i}`;
};
// Preço de um produto na moeda da loja: { txt, valor (unidades), moeda ('USD'|'BRL') }. Sem valor em R$ = US$.
export function precoLoja(p, lang) {
  const c = emReais(lang) ? precosPt.extras?.[p.id] : null;
  if (c == null) return { txt: `US$ ${p.usd}`, valor: p.usd, moeda: 'USD' };
  return { txt: reais(c, lang), valor: c / 100, moeda: 'BRL' };
}
// Preço "cheio" do pack (soma das guias) na moeda da loja, ou null.
export function cheioLoja(pack, guias, lang) {
  if (!pack.cheio) return null;
  if (!emReais(lang)) return `US$ ${pack.cheio}`;
  const soma = guias.reduce((s, g) => s + (precosPt.extras?.[g.id] ?? NaN), 0);
  return Number.isFinite(soma) ? reais(soma, lang) : null;
}
// Linha do pack em R$ (a de produtos.js cita US$ 29 e US$ 37). Só existe em pt (R$ só em pt).
export function linhaPackLoja(pack, guias, lang) {
  if (!emReais(lang)) return null;
  const pc = precosPt.extras?.[pack.id];
  const soma = guias.reduce((s, g) => s + (precosPt.extras?.[g.id] ?? NaN), 0);
  if (pc == null || !Number.isFinite(soma)) return null;
  return `Os 8 guias por ${reais(pc, lang)}: você economiza ${reais(soma - pc, lang)} sobre comprar um por um.`;
}
