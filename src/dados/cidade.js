// Cidade onde a pessoa está agora (uma das 5 da Grande Florianópolis), para os rótulos "onde você está".
// Regra: NUNCA pede permissão de localização. Só usa a posição se a permissão já foi dada (Permissions API) ou se
// uma tela já pegou a posição por botão (Explorar, Guías: ctx.ui.pos → informarPosicao).
// Sem permissão, sem resposta ou fora das 5 → "Gran Florianópolis". O município sai offline (src/dados/municipio.js).
import { t } from '../i18n.js';
import { municipioDe } from './municipio.js';

let atual = null; // 'Florianópolis' | 'São José' | 'Palhoça' | 'Biguaçu' | 'Gov. Celso Ramos' | null
let ultimaLeitura = 0;
const REVER_MS = 10 * 60e3;

export const cidadeAtual = () => atual;
// Nome para rótulo: a cidade atual ou a região.
export const nomeLugar = () => atual || t('Gran Florianópolis');

// O clima vem de UM ponto (WeatherAPI em -27.59,-48.55, centro de Florianópolis: CIDADE em api/_lib/coletor.mjs).
// O nome da cidade só aparece no clima se a pessoa está em Florianópolis; nas outras (ou sem localização), a região.
export const climaEmFloripa = () => atual === 'Florianópolis';

// Redesenha do jeito que o app já faz (main.js escuta 'sce-render'); detail.cidade deixa o main.js poupar formulário.
function avisar() {
  document.getElementById('tela')?.dispatchEvent(new CustomEvent('sce-render', { bubbles: true, detail: { cidade: true } }));
}

// Posição vinda de qualquer tela. `silencioso`: quem chama já vai redesenhar.
export function informarPosicao(pos, { silencioso = false } = {}) {
  if (!pos) return;
  ultimaLeitura = Date.now();
  const nova = municipioDe(pos.lat, pos.lon);
  if (nova === atual) return;
  atual = nova;
  if (!silencioso) avisar();
}

function ler() {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(
    (p) => informarPosicao({ lat: p.coords.latitude, lon: p.coords.longitude }),
    () => {}, // sem resposta: fica o que já havia (ou a região)
    { enableHighAccuracy: false, maximumAge: REVER_MS, timeout: 15000 },
  );
}

// Só lê se a permissão JÁ for 'granted'; 'prompt' e 'denied' nunca disparam o pedido do navegador.
export async function iniciarCidade() {
  if (!navigator.permissions?.query || !navigator.geolocation) return;
  let st;
  try { st = await navigator.permissions.query({ name: 'geolocation' }); } catch { return; }
  if (st.state === 'granted') ler();
  st.onchange = () => {
    if (st.state === 'granted') ler();
    else if (atual) { atual = null; avisar(); } // permissão retirada: volta para a região
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && st.state === 'granted' && Date.now() - ultimaLeitura > REVER_MS) ler();
  });
}
