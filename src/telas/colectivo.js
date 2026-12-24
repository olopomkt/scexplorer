// Colectivo (transporte público): como pagar, que linha pega para cada praia, terminais de integração,
// ônibus para Palhoça, São José, Biguaçu e GCR, dicas e apps. Conteúdo de pesquisa com fonte (conferido:false).
import { t, tx } from '../i18n.js';
import { ic, cab, seg, chips, esc, link } from '../ui.js';
import { PRAIAS, REGIOES } from '../conteudo/lugares.js';
import { TRANSPORTE } from '../conteudo/guias.js';
import { TERMINAIS, INTERMUNICIPAL, AVISOS_ONIBUS, DICAS_ONIBUS, APPS_ONIBUS, CONFERIDO } from '../conteudo/transporte.js';
import { onibusDaPraia, temOnibus } from '../motor/onibus.js';
import { optsPerfil } from '../motor/perfil.js';

const fonte = (u) => (u ? `<a class="fonte" href="${esc(u)}" target="_blank" rel="noopener">${t('Fuente')} ${ic('externo')}</a>` : '');
const terminal = (id) => TERMINAIS.find((x) => x.id === id);
const linhas = (l) => (l || []).map((x) => `<span class="linha-bus">${esc(x)}</span>`).join('');

// bloco reaproveitado no detalhe da praia
export function blocoOnibus(p) {
  const o = onibusDaPraia(p.id); if (!o) return '';
  const tr = o.troca ? terminal(o.troca) : null;
  return `<section class="bus-praia vidro"><h2>${ic('onibus')}${t('Cómo llegar en colectivo')}</h2>
    <div class="bus-linhas">${linhas(o.linhas)}${tr ? `<span class="bus-troca">${ic('rota')}${t('cambiás en')} <b>${esc(tr.nome)}</b></span>` : ''}</div>
    <p>${esc(tx(o.texto))}</p><div class="bus-pe">${fonte(o.fonte)}${link('/transito?aba=colectivos', `${t('Todo sobre el colectivo')}${ic('seta')}`)}</div></section>`;
}

const pagar = () => {
  const l = [...['onibus-sem-dinheiro', 'onibus-pix', 'onibus-cartao'].map((id) => TRANSPORTE.find((x) => x.id === id)), DICAS_ONIBUS.find((x) => x.id === 'cartao-turista')].filter(Boolean);
  return `<div class="bus-pagar">${l.map((x) => `<div class="vidro"><b>${esc(tx(x.titulo))}</b><p>${esc(tx(x.texto))}</p>${fonte(x.fonte)}</div>`).join('')}</div>`;
};

// avisos com prazo (greve, horário de festas): saem sozinhos no dia seguinte ao `ate` (data de Brasília)
export const avisosOnibus = (agora = new Date()) => { const hoje = agora.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); return AVISOS_ONIBUS.filter((x) => x.ate >= hoje); };
const avisos = () => { const l = avisosOnibus(); return l.length ? `<div class="card-lista vidro">${l.map((x) => `<div class="g-item"><b>${ic('alerta')} ${esc(tx(x.titulo))}</b><p>${esc(tx(x.texto))}</p>${fonte(x.fonte)}</div>`).join('')}</div>` : ''; };

export const colectivo = {
  render(ctx) {
    const aba = ctx.ui.aba || 'praias';
    const reg = ctx.ui.reg || 'todas';
    let corpo;
    if (aba === 'praias') {
      const regs = [...new Set(PRAIAS.filter((p) => temOnibus(p.id)).map((p) => p.regiao))];
      const lista = PRAIAS.filter((p) => temOnibus(p.id) && (reg === 'todas' || p.regiao === reg));
      corpo = `${chips('reg', [['todas', t('Todas')], ...regs.map((r) => [r, tx(REGIOES[r])])], reg)}
        <div class="card-lista vidro">${lista.map((p) => { const o = onibusDaPraia(p.id), tr = o.troca ? terminal(o.troca) : null; return `<div class="bus-item">
          <div class="bus-cab">${link(`/playa/${p.id}`, `<b>${esc(p.nome)}</b>`)}<small>${esc(tx(REGIOES[p.regiao]))}</small></div>
          <div class="bus-linhas">${linhas(o.linhas)}${tr ? `<span class="bus-troca">${ic('rota')}${t('cambiás en')} <b>${esc(tr.nome)}</b></span>` : ''}</div>
          <p>${esc(tx(o.texto))}</p>${fonte(o.fonte)}</div>`; }).join('') || `<p class="nota-m">${t('Sin datos para esta zona todavía.')}</p>`}</div>`;
    } else if (aba === 'terminais') {
      corpo = `<p class="nota-m">${ic('info')}${t('Con el cartão pagás una vez y cambiás de colectivo en la terminal, dentro de 3 horas.')}</p>
        <div class="card-lista vidro">${TERMINAIS.map((x) => `<div class="bus-item"><div class="bus-cab"><b>${esc(x.nome)}</b><small>${esc(tx(x.onde))}</small></div><p>${esc(tx(x.atende))}</p>${fonte(x.fonte)}</div>`).join('')}</div>`;
    } else if (aba === 'cidades') {
      corpo = `<p class="nota-m">${ic('info')}${t('Cada ciudad tiene sus propias empresas de colectivo, con otra tarifa. En Gob. Celso Ramos, Porto Belo y Bombinhas hay líneas gratis.')}</p>
        <div class="card-lista vidro">${INTERMUNICIPAL.map((x) => `<div class="bus-item"><div class="bus-cab"><b>${esc(tx(x.destino))}</b><small>${esc(x.empresa)}${x.tarifa ? ` · ${esc(x.tarifa)}` : ''}</small></div>
          ${x.linhas?.length ? `<div class="bus-linhas">${linhas(x.linhas)}</div>` : ''}${x.sai_de ? `<p>${ic('pino')}${esc(tx(x.sai_de))}</p>` : ''}${x.pagamento ? `<p>${ic('carteira')}${esc(tx(x.pagamento))}</p>` : ''}${fonte(x.fonte)}</div>`).join('')}</div>`;
    } else {
      corpo = `<h2 class="sec-t">${ic('lampada')}${t('Consejos')}</h2><div class="card-lista vidro">${DICAS_ONIBUS.map((x) => `<div class="g-item"><b>${esc(tx(x.titulo))}</b><p>${esc(tx(x.texto))}</p>${fonte(x.fonte)}</div>`).join('')}</div>
        <h2 class="sec-t">${ic('celular')}${t('Apps para ver el colectivo')}</h2><div class="card-lista vidro">${APPS_ONIBUS.map((x) => `<div class="g-item"><b>${esc(x.nome)}</b><p>${esc(tx(x.texto))}</p>${fonte(x.fonte)}</div>`).join('')}</div>`;
    }
    const semCarro = optsPerfil().transporte === 'onibus';
    return `${cab(t('Colectivo'))}
      ${semCarro ? `<p class="nota-m destaque">${ic('pessoa')}${t('Te movés en colectivo: en "¿Adónde voy ahora?" priorizamos playas con línea directa.')}</p>` : ''}
      ${avisos()}
      <h2 class="sec-t">${ic('carteira')}${t('Cómo pagar')}</h2>${pagar()}
      ${seg('aba', [['praias', t('Por playa')], ['terminais', t('Terminales')], ['cidades', t('Otras ciudades')], ['dicas', t('Consejos')]], aba)}
      ${corpo}
      <p class="rodape-m">${CONFERIDO ? '' : t('Líneas y horarios cambian: confirmá en la app o en la terminal antes de salir.')}</p>`;
  },
};
