// Telas unificadas (Onda 3): um item de menu com abas no padrão do app (.seg). Cada aba é uma tela antiga que segue
// igual por dentro; o hub põe o cabeçalho com o nome (uma vez só) e as abas, e tira o cabeçalho próprio da tela.
// A aba vai na URL (?aba=…), para link, aviso e favorito abrirem já na aba certa; a 1ª aba não leva ?aba.
import { t } from '../i18n.js';
import { cab } from '../ui.js';

export function hub(rota, nome, abas, { voltar = true } = {}) {
  const atual = (q) => abas.find(([id]) => id === q?.get('aba')) || abas[0];
  const href = (id) => (id === abas[0][0] ? rota : `${rota}?aba=${id}`);
  return {
    hub: true,
    rota,
    abas: abas.map(([id]) => id),
    // classe da tela da aba; 'sem-topo' sai porque o hub sempre desenha o cabeçalho
    classeDe: (q) => (atual(q)[2].classe || '').replace('sem-topo', '').trim(),
    render(ctx) {
      const [id, , tela] = atual(ctx.query);
      const corpo = tela.render(ctx).replace(/^\s*<header class="mcab">[\s\S]*?<\/header>/, '');
      const nav = `<nav class="seg seg-hub" role="tablist" aria-label="${t(nome)}" style="grid-template-columns:repeat(${abas.length},1fr)">${abas.map(([a, rotulo]) => `<a href="${href(a)}" data-link role="tab" aria-selected="${a === id}" class="${a === id ? 'on' : ''}">${t(rotulo)}</a>`).join('')}</nav>`;
      return `${cab(t(nome), { voltar })}${nav}<div class="hub-aba hub-${id}">${corpo}</div>`;
    },
    depois: (raiz, ctx) => atual(ctx.query)[2].depois?.(raiz, ctx),
  };
}
