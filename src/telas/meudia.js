// "Mi día": a pessoa monta o próprio dia com praias e lugares (guardado só no aparelho), reordena e compartilha.
import { t, tx } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, link, esc, cab, img } from '../ui.js';
import { lugar, CAT, ZONAS as REGIOES } from '../conteudo/catalogo.js';
import { distKm } from '../conteudo/lugares.js';
import { vazio } from './comum.js';

export const meuDia = {
  render() {
    const itens = prefs.meuDia.map(lugar).filter(Boolean);
    const linha = (x, i) => {
      const km = i ? Math.round(distKm(itens[i - 1], x)) : null;
      const ico = x.tipo === 'praia' ? `<span class="mini foto">${img(x.foto)}</span>` : `<span class="mini ic-cat">${ic(CAT[x.cat]?.ic || 'pino')}</span>`;
      return `<div class="md-lin vidro"><span class="md-n">${i + 1}</span>${link(x.tipo === 'praia' ? `/playa/${x.id}` : `/lugar/${x.id}`, `${ico}<div><b>${esc(x.nome)}</b><small>${esc(tx(CAT[x.cat]))} · ${esc(x.bairro || tx(REGIOES[x.regiao]) || '')}${km != null ? ` · ${t('{n} km de la anterior', { n: km })}` : ''}</small></div>`, 'md-link')}
        <div class="md-bts"><button type="button" class="btn-c" data-mover="${esc(x.id)}" data-passo="-1" aria-label="${t('Subir')}"${i ? '' : ' disabled'}>${ic('seta', '', 'transform:rotate(-90deg)')}</button><button type="button" class="btn-c" data-mover="${esc(x.id)}" data-passo="1" aria-label="${t('Bajar')}"${i < itens.length - 1 ? '' : ' disabled'}>${ic('seta', '', 'transform:rotate(90deg)')}</button><button type="button" class="btn-c" data-meu-dia="${esc(x.id)}" aria-label="${t('Quitar')}">${ic('x')}</button></div></div>`;
    };
    const total = itens.reduce((s, x, i) => s + (i ? distKm(itens[i - 1], x) : 0), 0);
    return `${cab(t('Mi día'))}
      <p class="nota-m">${ic('info')}${t('Sumá playas y lugares con el botón "Mi día" y ordenalos a tu gusto. Queda guardado solo en este celular.')}</p>
      ${itens.length ? `<div class="md-lista">${itens.map(linha).join('')}</div>
        <p class="rodape-m">${t('Recorrido aproximado: {n} km en línea recta.', { n: Math.round(total) })}</p>
        <div class="r-acoes solto"><button type="button" class="btn-sec" data-compartilhar="/mi-dia" data-titulo="${t('Mi día en Floripa')}" data-texto="${esc(itens.map((x, i) => `${i + 1}. ${x.nome}`).join(' · '))}">${ic('externo')}${t('Compartir')}</button>
        <a class="btn-sec" href="https://www.google.com/maps/dir/${itens.map((x) => encodeURIComponent(`${x.lat},${x.lon}`)).join('/')}" target="_blank" rel="noopener">${ic('navegar')}${t('Ver recorrido en el mapa')}</a></div>`
      : vazio(t('Tu día está vacío. Mirá {a} o {b} y tocá "Mi día".', { a: t('Explorar'), b: t('Itinerarios') }))}
      <div class="g-links">${link('/explorar', `${ic('bussola')}${t('Explorar')}`, 'btn-sec')}${link('/explorar?aba=itinerarios', `${ic('rota')}${t('Itinerarios')}`, 'btn-sec')}</div>`;
  },
};
