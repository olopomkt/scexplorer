// "¿Adónde voy ahora?": as 3 melhores praias para este momento, com os motivos, e o Plano B de cada uma.
import { t, tx, num, hh } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, img, link, esc, lot, cab, chips, seg, comoChegar } from '../ui.js';
import { REGIOES } from '../conteudo/lugares.js';
import { decidir, planoB } from '../motor/decisor.js';
import { seloDado } from './comum.js';
import { optsPerfil, temPerfil } from '../motor/perfil.js';

export const PERFIS = [['todos', 'Todos'], ['familia', 'En familia'], ['casal', 'En pareja'], ['sozinho', 'Solo'], ['amigos', 'Con amigos']];
const QUER = [['melhor', 'Lo mejor'], ['calmo', 'Mar calmo'], ['ondas', 'Olas'], ['vazio', 'Poca gente']];

// motivo = [chave em espanhol, variáveis]; números saem no formato do idioma
export const frase = ([k, vars]) => t(k, vars && Object.fromEntries(Object.entries(vars).map(([a, b]) => [a, typeof b === 'number' ? num(b) : b])));

function cardPraia(estado, r, i, perfil) {
  const p = r.praia, b = planoB(estado, p, { perfil });
  const alt = b.alternativas[0];
  const horario = b.chegarAntes ? t('Llegá antes de las {h}: después se llena (estimación).', { h: hh(b.chegarAntes) }) : b.esvazia ? t('Se vacía desde las {h} (estimación).', { h: hh(b.esvazia) }) : '';
  return `<article class="dec-card vidro">
    <div class="dec-topo">${link(`/playa/${p.id}`, `<span class="dec-foto foto">${img(p.foto)}<i>${i + 1}</i></span>`, '', ` aria-label="${esc(p.nome)}"`)}
      <div><h2>${link(`/playa/${p.id}`, esc(p.nome))}</h2><small>${esc(tx(REGIOES[p.regiao]))} · ${esc(tx(p.txt))}</small>${lot(r.nivel, true, 'dec-lot')}</div></div>
    <ul class="dec-mot">${r.motivos.map((m) => `<li>${ic('check')}${esc(frase(m))}</li>`).join('')}${r.contras.map((m) => `<li class="contra">${ic('alerta')}${esc(frase(m))}</li>`).join('')}</ul>
    ${horario ? `<p class="dec-hor">${ic('relogio')}${horario}</p>` : ''}
    ${alt ? `<p class="dec-b">${ic('rota')}<span>${t('Plan B si está llena')}: ${link(`/playa/${alt.praia.id}`, `<b>${esc(alt.praia.nome)}</b>`)} · ${num(alt.d, 0)} km · ${t(alt.nivel === 'baixa' ? 'Baja' : alt.nivel === 'media' ? 'Media' : 'Alta')}</span></p>` : ''}
    <div class="dec-acoes">${link(`/playa/${p.id}`, `${ic('info')}${t('Ver playa')}`, 'btn-sec')}<a class="btn-sec" href="${comoChegar(p.nome)}" target="_blank" rel="noopener">${ic('navegar')}${t('Cómo llegar')}</a></div>
  </article>`;
}

export const agora = {
  render(ctx) {
    const e = ctx.estado;
    const perfil = ctx.ui.perfil || prefs.perfil || 'todos';
    const quer = ctx.ui.quer || 'melhor';
    const carro = (ctx.ui.carro || prefs.carro || 'sim') === 'sim';
    const d = decidir(e, { ...optsPerfil(), perfil: perfil === 'todos' ? null : perfil, quer, carro });
    const filtros = `${chips('perfil', PERFIS.map(([v, r]) => [v, t(r)]), perfil)}${chips('quer', QUER.map(([v, r]) => [v, t(r)]), quer)}
      <div class="dec-carro">${seg('carro', [['sim', `${t('Con auto')}`], ['nao', t('Sin auto')]], carro ? 'sim' : 'nao')}</div>`;
    let corpo;
    if (d.noite) {
      corpo = `<div class="dec-aviso vidro">${ic('lua')}<div><b>${t('Las playas ya están vacías')}</b><p>${t('Para esta hora, mirá dónde comer y salir. Mañana temprano volvé acá para elegir la playa.')}</p>${link('/explorar?cat=noite', `${t('Comer y salir')}${ic('seta')}`, 'btn-pri pequeno')}</div></div>`;
    } else {
      corpo = `${d.chuvaGeral ? `<div class="dec-aviso vidro">${ic('chuva')}<div><b>${t('Lluvia en todas las zonas')}</b><p>${t('Hoy rinde más un plan bajo techo.')}</p>${link('/mi-dia?aba=lluvia', `${t('Día de lluvia')}${ic('seta')}`, 'btn-pri pequeno')}</div></div>` : ''}
        ${d.top.map((r, i) => cardPraia(e, r, i, perfil)).join('')}
        <h2 class="sub-t">${t('Otras opciones')}</h2>
        <div class="card-lista vidro">${d.lista.slice(3, 8).map((r) => link(`/playa/${r.praia.id}`, `<span class="q">${ic('guarda')}</span><div><b>${esc(r.praia.nome)}</b><small>${esc(tx(REGIOES[r.praia.regiao]))}${r.motivos[0] ? ` · ${esc(frase(r.motivos[0]))}` : ''}</small></div>${lot(r.nivel, false)}`, 'trecho')).join('')}</div>`;
    }
    return `${cab(t('¿Adónde voy ahora?'))}
      <p class="nota-m">${ic('info')}${t('Elegimos con el clima, el viento, el mar, el tránsito y la ocupación estimada de ahora. Sin inteligencia artificial: reglas a la vista.')}</p>
      ${temPerfil() ? '' : link('/mi-perfil?paso=1', `${ic('pessoa')}<span><b>${t('Configurá tu perfil')}</b><small>${t('Sugerencias según tu ritmo, tus gustos y dónde te hospedás.')}</small></span>${ic('seta')}`, 'pv-cta vidro')}
      ${filtros}${corpo}
      <p class="rodape-m">${t('La ocupación es una estimación del SC Explorer, no una medición.')}</p>${seloDado(e, 'baixo')}`;
  },
};
