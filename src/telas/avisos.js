// Avisos: o que vale agora em cima (vigentes; alerta oficial grave primeiro), depois os que ainda vão começar e,
// por dia ("Hoy", "Ayer", data), os que já passaram neste aparelho. Mesmo cartão do painel do sino; cada aviso leva
// à tela e aba certas. Abrir esta tela marca tudo como visto (o badge do sino zera).
import { t, partesSP, dataCurta } from '../i18n.js';
import { ic, cab, chips, link } from '../ui.js';
import { seloDado, vazio } from './comum.js';
import { avisosAgora, avisosPassados, marcarVistos } from '../dados/avisos-locais.js';
import { cartaoAviso } from './painel-avisos.js';
import { botaoInstalar } from './instalar.js';
import { plataforma, estaInstalado, versaoIOS } from '../dados/plataforma.js';
import { ROTA } from '../dados/avisos-regras.js';

// iPhone: push só com o app instalado na Tela de Início (iOS 16.4+). Explica e aponta o botão Instalar.
function cartaoIphone() {
  if (plataforma() !== 'ios') return '';
  const v = versaoIOS();
  if (v && v < 16.04) return `<section class="av-ios vidro" role="note">${ic('sino')}<div><b>${t('Avisos en el iPhone')}</b><p>${t('Tu iPhone necesita iOS 16.4 o superior para recibir avisos. Actualizalo en Ajustes → General.')}</p></div></section>`;
  if (estaInstalado()) return '';
  return `<section class="av-ios vidro" role="note">${ic('sino')}<div><b>${t('Avisos en el iPhone')}</b><p>${t('En iPhone, los avisos en el celular llegan solo con la app instalada en la pantalla de inicio (iOS 16.4 o más nuevo). Instalala y activalos desde Perfil.')}</p>
    ${botaoInstalar() || link('/perfil#instalar', `${ic('baixar')}${t('Cómo instalar')}`, 'btn-sec')}</div></section>`;
}

const secao = (titulo, itens, cls = '') => (itens.length ? `<section class="av-sec${cls ? ` ${cls}` : ''}"><h2>${titulo}</h2><div class="av-lista">${itens.map((a) => cartaoAviso(a)).join('')}</div></section>` : '');

export const avisos = {
  render(ctx) {
    const cat = ctx.ui.cat || 'todos';
    const filtro = (l) => (cat === 'todos' ? l : l.filter((a) => a.cat === cat));
    const agora = avisosAgora(ctx.estado);
    const comecou = (a) => !a.inicio || Date.parse(a.inicio) <= Date.now();
    const vigentes = filtro(agora.filter(comecou)).sort((a, b) => (b.grave ? 1 : 0) - (a.grave ? 1 : 0) || (b.oficial ? 1 : 0) - (a.oficial ? 1 : 0));
    const proximos = filtro(agora.filter((a) => !comecou(a))).sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio));
    // já passaram: agrupados pelo dia (Brasília) em que saíram da lista
    const hoje = partesSP().data, ontem = partesSP(new Date(Date.now() - 864e5)).data;
    const dias = new Map();
    for (const a of filtro(avisosPassados(ctx.estado))) {
      const d = partesSP(new Date(a.ultimo)).data;
      dias.set(d, [...(dias.get(d) || []), a]);
    }
    const passados = [...dias].map(([d, l]) => secao(d === hoje ? t('Hoy') : d === ontem ? t('Ayer') : dataCurta(d), l, 'passados')).join('');
    const nada = !vigentes.length && !proximos.length && !passados;
    return `${cab(t('Avisos'), { voltar: false, dir: agora.length ? `<span class="pilula agora">${agora.length === 1 ? t('1 activo') : t('{n} activos', { n: agora.length })}</span>` : '' })}
      ${cartaoIphone()}
      ${chips('cat', [['todos', t('Todos')], ['chuva', t('Clima')], ['uv', 'UV'], ['mar', t('Mar')], ['transito', t('Tránsito')], ['praia', t('Playas')]], cat)}
      <div class="av-tela">
        ${nada ? vazio(`${ic('check')} ${t('Todo tranquilo por ahora. Te avisamos acá si algo cambia.')}`) : ''}
        ${secao(t('Ahora'), vigentes, 'vigentes')}${secao(t('Próximos'), proximos)}${passados}
        ${link(ROTA.ajustes, `${ic('sino')}<span>${t('Avisos en el celular')}<small>${t('Tipos, ciudades, horario de silencio y notificación de prueba')}</small></span>${ic('seta', 'seta')}`, 'av-aj-link vidro')}
      </div>
      <p class="rodape-m">${t('Avisos oficiales del INMET y reglas sobre los datos de ahora. Elegí cuáles ver en Perfil.')}</p>${seloDado(ctx.estado, 'baixo')}`;
  },
  depois(raiz, ctx) {
    marcarVistos(ctx.estado);
    document.querySelectorAll('.menu .cont-avisos').forEach((x) => x.remove());
  },
};
