// O clima de UMA zona no formato de estado.clima (26/12/2026). Toda tela lê estado.clima; trocar aqui troca o cartão, a
// animação, as dicas, os avisos e os roteiros de uma vez. Sem DOM: roda no Node (testes).
const CAMPOS = ['temp', 'sensacao', 'cond', 'icone', 'dia', 'umidade', 'uv', 'nuvens', 'visib_km', 'vento_kmh', 'vento_dir', 'vento_grau', 'rajada_kmh', 'max', 'min',
  'chovendo', 'certeza', 'medidor', 'trovoada_perto', 'chuva_prob_6h', 'chuva_prox_6h_mm'];
export function climaNaZona(estado, zona) {
  const z = zona && estado?.zonas?.[zona], c = estado?.clima;
  if (!z || !c || !z.horas) return estado; // coletor antigo (sem horas por zona) ou zona sem leitura: fica o geral
  const clima = { ...c };
  for (const k of CAMPOS) if (z[k] !== undefined) clima[k] = z[k];
  const porHora = new Map(z.horas.map((h) => [h.t, h]));
  clima.horas = (c.horas || []).map((h) => porHora.get(h.t) || h);
  return { ...estado, clima, clima_zona: zona };
}
export const NOME_ZONA = { norte: 'Norte de la Isla', centro: 'Centro de Florianópolis', leste: 'Este y Lagoa', sul: 'Sur de la Isla', continente: 'São José', palhoca: 'Palhoça', gcr: 'Gob. Celso Ramos',
  tijucas: 'Tijucas', portobelo: 'Porto Belo', bombinhas: 'Bombinhas' };
// Zonas onde chove agora, menos a `fora`.
export const zonasComChuva = (estado, fora = null) => Object.keys(NOME_ZONA).filter((k) => k !== fora && estado?.zonas?.[k]?.chovendo);
