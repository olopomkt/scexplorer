// "Mi día": a pessoa monta o próprio dia com praias e lugares (guardado só no aparelho), reordena e compartilha.
// 16/12/2026: a distância de cada perna é a de carro aproximada (pela ponte quando troca de lado, com aviso), e um
// botão ordena tudo pelo caminho mais curto (motor/roteiro.js: café primeiro, noite por último, a partir da hospedagem).
import { t, tx } from '../i18n.js';
import { prefs, moverMeuDia } from '../prefs.js';
import { ic, link, esc, cab, img } from '../ui.js';
import { lugar, CAT, ZONAS as REGIOES } from '../conteudo/catalogo.js';
import { distRota, ladoDe, CENTRO_ZONA } from '../motor/geo.js';
import { ordenarPorCaminho } from '../motor/roteiro.js';
import { optsPerfil } from '../motor/perfil.js';
import { vazio } from './comum.js';

const comprimento = (rota) => rota.reduce((s, x, i) => s + (i ? distRota(rota[i - 1], x) : 0), 0);

// Leva a lista guardada para a ordem `alvo` com as trocas de vizinhos que o prefs.js já sabe gravar.
function aplicarOrdem(alvo) {
  alvo.forEach((id, i) => { for (let j = prefs.meuDia.indexOf(id); j > i; j--) moverMeuDia(id, -1); });
}

export const meuDia = {
  depois(raiz) {
    raiz.querySelector('[data-md-ordenar]')?.addEventListener('click', (ev) => {
      const b = ev.currentTarget;
      aplicarOrdem(b.dataset.mdOrdenar.split(','));
      b.dispatchEvent(new CustomEvent('sce-render', { bubbles: true }));
    });
  },
  render() {
    const itens = prefs.meuDia.map(lugar).filter(Boolean);
    const linha = (x, i) => {
      const ant = i ? itens[i - 1] : null;
      const km = ant ? Math.round(distRota(ant, x)) : null;
      const ponte = ant && ladoDe(ant) !== ladoDe(x) ? ` · <span class="md-ponte">${t('cruza el puente')}</span>` : '';
      const ico = x.tipo === 'praia' ? `<span class="mini foto">${img(x.foto)}</span>` : `<span class="mini ic-cat">${ic(CAT[x.cat]?.ic || 'pino')}</span>`;
      return `<div class="md-lin vidro"><span class="md-n">${i + 1}</span>${link(x.tipo === 'praia' ? `/playa/${x.id}` : `/lugar/${x.id}`, `${ico}<div><b>${esc(x.nome)}</b><small>${esc(tx(CAT[x.cat]))} · ${esc(x.bairro || tx(REGIOES[x.regiao]) || '')}${km != null ? ` · ${t('{n} km de la anterior', { n: km })}` : ''}${ponte}</small></div>`, 'md-link')}
        <div class="md-bts"><button type="button" class="btn-c" data-mover="${esc(x.id)}" data-passo="-1" aria-label="${t('Subir')}"${i ? '' : ' disabled'}>${ic('seta', '', 'transform:rotate(-90deg)')}</button><button type="button" class="btn-c" data-mover="${esc(x.id)}" data-passo="1" aria-label="${t('Bajar')}"${i < itens.length - 1 ? '' : ' disabled'}>${ic('seta', '', 'transform:rotate(90deg)')}</button><button type="button" class="btn-c" data-meu-dia="${esc(x.id)}" aria-label="${t('Quitar')}">${ic('x')}</button></div></div>`;
    };
    const total = comprimento(itens);
    // a ordem mais curta, saindo da zona onde a pessoa se hospeda (quando ela disse); o botão só aparece se encurta 1 km ou mais
    const base = optsPerfil().base;
    const ini = base && CENTRO_ZONA[base] ? CENTRO_ZONA[base] : null;
    const ord = itens.every((x) => Number.isFinite(x.lat)) ? ordenarPorCaminho(itens, ini) : itens;
    const com = (l) => comprimento(ini ? [ini, ...l] : l);
    const ganho = Math.round(com(itens) - com(ord));
    const ordenar = ganho >= 1 && ord.some((x, i) => x.id !== itens[i].id)
      ? `<button type="button" class="btn-sec" data-md-ordenar="${esc(ord.map((x) => x.id).join(','))}">${ic('rota')}${t('Ordenar por cercanía (−{n} km)', { n: ganho })}</button>` : '';
    return `${cab(t('Mi día'))}
      <p class="nota-m">${ic('info')}${t('Sumá playas y lugares con el botón "Mi día" y ordenalos a tu gusto. Queda guardado solo en este celular.')}</p>
      ${itens.length ? `<div class="md-lista">${itens.map(linha).join('')}</div>
        <p class="rodape-m">${t('Recorrido aproximado: {n} km.', { n: Math.round(total) })}</p>
        <div class="r-acoes solto">${ordenar}<button type="button" class="btn-sec" data-compartilhar="/mi-dia" data-titulo="${t('Mi día en Floripa')}" data-texto="${esc(itens.map((x, i) => `${i + 1}. ${x.nome}`).join(' · '))}">${ic('externo')}${t('Compartir')}</button>
        <a class="btn-sec" href="https://www.google.com/maps/dir/${itens.map((x) => encodeURIComponent(`${x.lat},${x.lon}`)).join('/')}" target="_blank" rel="noopener">${ic('navegar')}${t('Ver recorrido en el mapa')}</a></div>`
      : vazio(t('Tu día está vacío. Mirá {a} o {b} y tocá "Mi día".', { a: t('Explorar'), b: t('Itinerarios') }))}
      <div class="g-links">${link('/explorar', `${ic('bussola')}${t('Explorar')}`, 'btn-sec')}${link('/explorar?aba=itinerarios', `${ic('rota')}${t('Itinerarios')}`, 'btn-sec')}</div>`;
  },
};
