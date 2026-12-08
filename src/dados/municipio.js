// Em que município a pessoa está, OFFLINE: ponto-no-polígono sobre o contorno dos 5 municípios do app
// (Florianópolis, São José, Palhoça, Biguaçu e Gov. Celso Ramos). Fonte do contorno: IBGE, API de malhas v3
// (detalhes em src/dados/municipios-malha.js e scripts/gerar-municipios.mjs). Sem DOM: roda no Node para os testes.
import { CIDADES, VIZINHOS } from './municipios-malha.js';

// Raio de tolerância no litoral: o contorno do IBGE é simplificado e a areia (ou o barco) às vezes cai fora dele.
// Só vale quando o ponto não está dentro de nenhum vizinho por terra (aí é outra cidade, e não a praia).
const TOLERANCIA_KM = 1.5;

function dentro(lon, lat, anel) {
  let d = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i], [xj, yj] = anel[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}
// Distância em km do ponto até a borda do anel (projeção plana local; erro desprezível nesta escala).
function distanciaKm(lon, lat, anel) {
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180), ky = 110.57;
  let m = Infinity;
  for (let i = 0; i < anel.length - 1; i++) {
    const ax = (anel[i][0] - lon) * kx, ay = (anel[i][1] - lat) * ky;
    const dx = (anel[i + 1][0] - anel[i][0]) * kx, dy = (anel[i + 1][1] - anel[i][1]) * ky;
    const f = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(ax + f * dx, ay + f * dy));
  }
  return m;
}
const contem = (poligonos, lon, lat) => poligonos.some((anel) => dentro(lon, lat, anel));

// Devolve 'Florianópolis' | 'São José' | 'Palhoça' | 'Biguaçu' | 'Gov. Celso Ramos' ou null (fora das 5).
export function municipioDe(lat, lon) {
  if (!Number.isFinite(+lat) || !Number.isFinite(+lon)) return null;
  lat = +lat; lon = +lon;
  for (const [nome, p] of Object.entries(CIDADES)) if (contem(p, lon, lat)) return nome;
  if (Object.values(VIZINHOS).some((p) => contem(p, lon, lat))) return null;
  let melhor = null, menor = TOLERANCIA_KM;
  for (const [nome, p] of Object.entries(CIDADES)) {
    const d = Math.min(...p.map((anel) => distanciaKm(lon, lat, anel)));
    if (d <= menor) { menor = d; melhor = nome; }
  }
  return melhor;
}
