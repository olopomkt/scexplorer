// Cidade onde a pessoa está agora (uma das 5 da Grande Florianópolis), para os rótulos "onde você está".
// Regra: NUNCA pede permissão de localização. Só usa a posição se a permissão já foi dada (Permissions API) ou se
// uma tela já pegou a posição por botão (Explorar, Guías: ctx.ui.pos → informarPosicao).
// Sem permissão, sem resposta ou fora das 5 → "Gran Florianópolis". O município sai offline (src/dados/municipio.js).
import { t } from '../i18n.js';
import { municipioDe } from './municipio.js';
import { CENTRO_ZONA, distKm } from '../motor/geo.js';

let atual = null; // 'Florianópolis' | 'São José' | 'Palhoça' | 'Biguaçu' | 'Gov. Celso Ramos' | null
let zona = null; // zona de clima da posição (chave de CENTRO_ZONA), ou null sem posição ou longe da região
let ultimaLeitura = 0;
const REVER_MS = 10 * 60e3;

export const cidadeAtual = () => atual;
// Nome para rótulo: a cidade atual ou a região.
export const nomeLugar = () => atual || t('Gran Florianópolis');

// Zona de clima mais perto da posição (até 25 km). O clima é por zona desde 26/12/2026: src/dados/clima-local.js.
export const zonaAtual = () => zona;
export function zonaDoPonto(pos) {
  const [k, d] = Object.entries(CENTRO_ZONA).map(([id, c]) => [id, distKm(pos, c)]).sort((a, b) => a[1] - b[1])[0];
  return d <= 25 ? k : null;
}

// Redesenha do jeito que o app já faz (main.js escuta 'sce-render'); detail.cidade deixa o main.js poupar formulário.
function avisar() {
  document.getElementById('tela')?.dispatchEvent(new CustomEvent('sce-render', { bubbles: true, detail: { cidade: true } }));
}

// Posição vinda de qualquer tela. `silencioso`: quem chama já vai redesenhar.
export function informarPosicao(pos, { silencioso = false } = {}) {
  if (!pos) return;
  ultimaLeitura = Date.now();
  const nova = municipioDe(pos.lat, pos.lon);
  const novaZona = zonaDoPonto(pos);
  if (nova === atual && novaZona === zona) return;
  atual = nova; zona = novaZona;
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
    else if (atual || zona) { atual = null; zona = null; avisar(); } // permissão retirada: volta para a região
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && st.state === 'granted' && Date.now() - ultimaLeitura > REVER_MS) ler();
  });
}
