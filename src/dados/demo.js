// Modo demo: um dia de verão plausível montado em volta da hora atual. Só aparece quando não há
// dado real (ou com ?demo na URL) e a tela mostra "Datos de ejemplo".
import { TRECHOS_DEMO } from './trechos-demo.js';
import LINHAS from './trechos-demo-linhas.json';

export function estadoDemo() {
  const agora = new Date();
  const sp = new Date(agora.getTime() - 3 * 36e5); // relógio de Florianópolis
  const data = sp.toISOString().slice(0, 10);
  const h0 = sp.getUTCHours();
  const iso = (d, h, m = 0) => `${d}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00-03:00`;
  const amanha = new Date(sp.getTime() + 864e5).toISOString().slice(0, 10);
  const depois = new Date(sp.getTime() + 2 * 864e5).toISOString().slice(0, 10);
  const d3 = new Date(sp.getTime() + 3 * 864e5).toISOString().slice(0, 10);
  const d4 = new Date(sp.getTime() + 4 * 864e5).toISOString().slice(0, 10);
  // pontos de 3 em 3 horas dos dias sem "hora por hora" (mesmo formato do coletor)
  const h3 = (base, chuva) => [0, 3, 6, 9, 12, 15, 18, 21].map((h) => ({ h, temp: Math.round(base + 4 * Math.sin(((h - 9) / 24) * 2 * Math.PI)), prob: chuva && h >= 15 ? 70 : 10, cond: chuva && h >= 15 ? 'chuva' : 'parcial', icone: chuva && h >= 15 ? 'chuva' : h >= 6 && h < 19 ? 'sol-nuvem' : 'lua-nuvem' }));
  const horas = [];
  for (let i = 0; i < 25; i++) {
    const hh = (h0 + i) % 24, d = h0 + i < 24 ? data : amanha;
    const dia = hh >= 6 && hh < 19;
    const temp = Math.round(22 + 6 * Math.sin(((hh - 9) / 24) * 2 * Math.PI));
    const prob = hh >= 17 && hh <= 20 && d === data ? 70 : 10;
    horas.push({ t: iso(d, hh), temp, prob, mm: prob > 50 ? 1.2 : 0, uv: dia ? Math.max(0, Math.round(11 * Math.sin(((hh - 6) / 13) * Math.PI))) : 0, cond: prob > 50 ? 'chuva' : dia ? 'parcial' : 'despejado', icone: prob > 50 ? 'chuva' : dia ? 'sol-nuvem' : 'lua' });
  }
  // traçado pelas vias reais (OSM, scripts/trechos-demo.mjs); reta só se faltar
  const linha = (t) => LINHAS[t.id] || [t.a, t.b];
  const trechos = TRECHOS_DEMO.map((t) => ({ ...t, linha: linha(t), a: undefined, b: undefined }));
  return {
    versao: 1, fonte: 'demo', atualizado: agora.toISOString(),
    clima: {
      temp: 27, sensacao: 29, cond: 'parcial', icone: h0 >= 6 && h0 < 19 ? 'sol-nuvem' : 'lua-nuvem', dia: h0 >= 6 && h0 < 19,
      uv: 7, vento_kmh: 16, vento_dir: 'NE', rajada_kmh: 28, umidade: 72, nuvens: 40, max: 29, min: 21,
      uv_max_hoje: 11, pico_uv: [11, 15], pico_calor: [13, 16], chuva_prob_6h: 70, chuva_prox_6h_mm: 3.5, chuva_24h_passadas_mm: 0,
      horas, lido_em: agora.toISOString(),
      dias: [
        { data, max: 29, min: 21, prob: 70, mm: 4, uv: 11, cond: 'parcial', icone: 'sol-nuvem' },
        { data: amanha, max: 30, min: 22, prob: 10, mm: 0, uv: 11, cond: 'despejado', icone: 'sol' },
        { data: depois, max: 24, min: 20, prob: 80, mm: 12, uv: 6, cond: 'chuva', icone: 'chuva', vento_max: 31, rajada_max: 52, nascer: '05:12', por: '18:52', h3: h3(22, true), fonte: 'WeatherAPI' },
        { data: d3, max: 27, min: 20, prob: 30, mm: 1.5, uv: 10, cond: 'parcial', icone: 'sol-nuvem', vento_max: 18, rajada_max: 33, nascer: '05:12', por: '18:52', h3: h3(23, false), fonte: 'Open-Meteo' },
        { data: d4, max: 29, min: 21, prob: 15, mm: 0, uv: 11, cond: 'despejado', icone: 'sol', vento_max: 14, rajada_max: 27, nascer: '05:12', por: '18:53', h3: h3(25, false), fonte: 'Open-Meteo' },
      ],
      astro: { nascer: '05:13', por: '18:50', lua: 'gibosa_crescente', lua_ilum: 90, amanha: { nascer: '05:12', por: '18:51' } },
    },
    mar: {
      onda_m: 1.2, regioes_iguais: false, agua_c: 21, lido_em: agora.toISOString(),
      regioes: { norte: { onda_m: 0.6, agua_c: 22 }, leste: { onda_m: 1.2, agua_c: 21 }, sul: { onda_m: 1.6, agua_c: 20 }, bombinhas: { onda_m: 0.9, agua_c: 22 } },
      mare: { fonte: 'demo', eventos: [
        { t: iso(data, 4, 12), tipo: 'alta', m: 0.8 }, { t: iso(data, 10, 25), tipo: 'baixa', m: 0.2 },
        { t: iso(data, 16, 37), tipo: 'alta', m: 0.8 }, { t: iso(data, 22, 50), tipo: 'baixa', m: 0.3 },
        { t: iso(amanha, 5, 0), tipo: 'alta', m: 0.8 }, { t: iso(amanha, 11, 10), tipo: 'baixa', m: 0.2 },
      ] },
      dias: [{ data, onda_max: 1.3 }, { data: amanha, onda_max: 1.1 }, { data: depois, onda_max: 1.8 }, { data: d3, onda_max: 1.2 }, { data: d4, onda_max: null }],
    },
    transito: { lido_em: agora.toISOString(), trechos, incidentes: [
      { tipo: 'congestionamento', mag: 2, atraso_min: 11, km: 3.2, de: 'SC-401', para: 'Jurerê', vias: ['SC-401'], inicio: agora.toISOString(), ponto: [-27.5, -48.49], linha: [] },
      { tipo: 'obras', mag: 1, atraso_min: 3, km: 0.4, de: 'Rodovia SC-406', para: 'Rio Tavares', vias: ['SC-406'], inicio: agora.toISOString(), ponto: [-27.64, -48.49], linha: [] },
    ] },
    zonas: {
      norte: { temp: 28, cond: 'chuva', icone: 'chuva', vento_kmh: 14, vento_dir: 'NE', vento_grau: 45, rajada_kmh: 24, chuva_prob_3h: 20, chuva_mm_3h: 0, horas, chovendo: true, certeza: 'medida', medidor: { nome: 'Rio Vermelho', min: 8, km: 6 } },
      leste: { temp: 27, cond: 'parcial', icone: 'sol-nuvem', vento_kmh: 18, vento_dir: 'NE', vento_grau: 45, rajada_kmh: 30, chuva_prob_3h: 30, chuva_mm_3h: 0, horas, chovendo: false, certeza: 'incerta', medidor: null },
      sul: { temp: 26, cond: 'nublado', icone: 'nuvem', vento_kmh: 20, vento_dir: 'NNE', vento_grau: 22, rajada_kmh: 32, chuva_prob_3h: 40, chuva_mm_3h: 0.4, horas, chovendo: false, certeza: 'medida', medidor: { nome: 'aeroporto', min: 20, km: 8 }, trovoada_perto: true },
      palhoca: { temp: 27, cond: 'parcial', icone: 'sol-nuvem', vento_kmh: 16, vento_dir: 'NE', vento_grau: 45, rajada_kmh: 27, chuva_prob_3h: 20, chuva_mm_3h: 0, horas, chovendo: false, certeza: 'estimada', medidor: null },
      gcr: { temp: 28, cond: 'despejado', icone: 'sol', vento_kmh: 10, vento_dir: 'NE', vento_grau: 45, rajada_kmh: 18, chuva_prob_3h: 10, chuva_mm_3h: 0, horas, chovendo: false, certeza: 'estimada', medidor: null },
      portobelo: { temp: 28, cond: 'parcial', icone: 'sol-nuvem', vento_kmh: 13, vento_dir: 'NE', vento_grau: 45, rajada_kmh: 22, chuva_prob_3h: 20, chuva_mm_3h: 0, horas, chovendo: false, certeza: 'medida', medidor: { nome: 'Bombas, Bombinhas', min: 14, km: 6 } },
      bombinhas: { temp: 27, cond: 'despejado', icone: 'sol', vento_kmh: 17, vento_dir: 'NE', vento_grau: 45, rajada_kmh: 29, chuva_prob_3h: 10, chuva_mm_3h: 0, horas, chovendo: false, certeza: 'medida', medidor: { nome: 'Bombas, Bombinhas', min: 14, km: 3 } },
      lido_em: agora.toISOString(),
    },
    rotas: { sentido: h0 >= 15 ? 'volta' : 'ida', origem: 'Centro', lido_em: agora.toISOString(), rotas: [
      { id: 'jurere', nome: 'Jurerê', km: 25.8, min: 41, livre_min: 29, usual_min: 33, atraso_min: 12 },
      { id: 'lagoa', nome: 'Lagoa da Conceição', km: 14.5, min: 31, livre_min: 22, usual_min: 24, atraso_min: 9 },
      { id: 'campeche', nome: 'Campeche', km: 13.9, min: 23, livre_min: 21, usual_min: 22, atraso_min: 2 },
      { id: 'guarda', nome: 'Guarda do Embaú', km: 52, min: 49, livre_min: 46, usual_min: 48, atraso_min: 3 },
    ] },
    cambio: { usd: 5.70, ars: 0.0035, clp: 0.0055, uyu: 0.14, eur: 6.6, cotado_em: null, fonte: 'demo', lido_em: agora.toISOString() },
    avisos_inmet: [], balneabilidade: null, falhas: {},
  };
}
