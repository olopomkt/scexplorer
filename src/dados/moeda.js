// Moeda da loja de guias (09/12). Quem decide é a LANDING, pelo país do IP: GET www.scexplorer.online/api/precos devolve
// { moeda: 'brl'|'usd', extras: { id: centavos } }, a mesma regra que o /api/checkout-extra usa para cobrar.
// Brasil = R$ (guia R$ 37 / R$ 47, pack R$ 147), o resto = US$ (produtos.js). Falhou = fica em US$, que é o que o checkout
// cobra de quem está fora do Brasil. Ao chegar a resposta em R$, a tela se redesenha (evento 'sce-conta').
export const PRECOS_URL = 'https://www.scexplorer.online/api/precos';
export const moedaLoja = { moeda: 'usd', extras: null };
let pedido = null;

export function carregarMoedaLoja() {
  if (pedido) return pedido;
  pedido = fetch(PRECOS_URL, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (d?.moeda === 'brl' && d.extras && typeof d.extras === 'object') {
        Object.assign(moedaLoja, { moeda: 'brl', extras: d.extras });
        window.dispatchEvent(new CustomEvent('sce-conta'));
      }
    })
    .catch(() => {});
  return pedido;
}

const reais = (centavos, lang) => {
  const c = Math.round(centavos), i = Math.floor(c / 100), r = c % 100;
  return `R$ ${r ? `${i}${lang === 'en' ? '.' : ','}${String(r).padStart(2, '0')}` : i}`;
};
// Preço de um produto na moeda da loja: { txt, valor (unidades), moeda ('USD'|'BRL') }. Sem valor em R$ = US$.
export function precoLoja(p, lang) {
  const c = moedaLoja.moeda === 'brl' ? moedaLoja.extras?.[p.id] : null;
  if (c == null) return { txt: `US$ ${p.usd}`, valor: p.usd, moeda: 'USD' };
  return { txt: reais(c, lang), valor: c / 100, moeda: 'BRL' };
}
// Preço "cheio" do pack (soma das guias) na moeda da loja, ou null.
export function cheioLoja(pack, guias, lang) {
  if (!pack.cheio) return null;
  if (moedaLoja.moeda !== 'brl') return `US$ ${pack.cheio}`;
  const soma = guias.reduce((s, g) => s + (moedaLoja.extras?.[g.id] ?? NaN), 0);
  return Number.isFinite(soma) ? reais(soma, lang) : null;
}
// Linha do pack em R$ (a de produtos.js cita US$ 29 e US$ 37).
export function linhaPackLoja(pack, guias, lang) {
  if (moedaLoja.moeda !== 'brl') return null;
  const pc = moedaLoja.extras?.[pack.id];
  const soma = guias.reduce((s, g) => s + (moedaLoja.extras?.[g.id] ?? NaN), 0);
  if (pc == null || !Number.isFinite(soma)) return null;
  const v = reais(pc, lang), e = reais(soma - pc, lang);
  return {
    es: `Las 8 guías por ${v}: ahorrás ${e} sobre comprarlas una por una.`,
    pt: `Os 8 guias por ${v}: você economiza ${e} sobre comprar um por um.`,
    en: `All 8 guides for ${v}: you save ${e} versus buying them one by one.`,
  }[lang] || null;
}
