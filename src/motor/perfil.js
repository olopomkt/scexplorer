// Perfil de viagem (configurado na primeira abertura e editável no Perfil). Só regras: cada resposta vira peso
// no decisor (/ahora) e nos roteiros. Nada sai do aparelho.
import { prefs } from '../prefs.js';

// Perguntas, na ordem dos passos. multi = pode marcar várias. so = só aparece se a condição valer.
export const PERGUNTAS = {
  grupo: { tit: '¿Con quién viajás?', ops: [['familia', 'En familia', 'gente'], ['casal', 'En pareja', 'coracao'], ['sozinho', 'Solo', 'pessoa'], ['amigos', 'Con amigos', 'chama']] },
  criancas: { tit: '¿Qué edad tienen los chicos?', multi: true, so: (v) => v.grupo === 'familia', ops: [['bebes', 'Bebés (0 a 3)'], ['chicos', 'Chicos (4 a 10)'], ['adoles', 'Adolescentes']] },
  ritmo: { tit: '¿Cómo querés tus días?', ops: [['calmo', 'Tranquilos, sin apuro', 'lua'], ['equilibrado', 'Un poco de todo', 'sol'], ['agitado', 'A full, mucho para hacer', 'chama']] },
  finde: { tit: '¿Y el fin de semana?', ops: [['tranquilo', 'Más tranquilo'], ['igual', 'Igual que en la semana'], ['movido', 'Más movido']] },
  objetivo: { tit: '¿Qué querés de este viaje?', ops: [['maximo', 'Aprovechar al máximo', 'alvo'], ['descansar', 'Descansar y desconectar', 'guarda'], ['conhecer', 'Conocer y comer bien', 'bussola'], ['festa', 'Salir y divertirme', 'chama']] },
  gostos: { tit: '¿Qué te gusta?', multi: true, ops: [['praia', 'Playa'], ['natureza', 'Naturaleza y senderos'], ['gastronomia', 'Comer bien'], ['noite', 'Noche y bares'], ['cultura', 'Historia y cultura'], ['surf', 'Surf y deportes de agua'], ['fotos', 'Miradores y fotos'], ['escondidos', 'Lugares escondidos']] },
  transporte: { tit: '¿Cómo te movés?', ops: [['carro', 'Auto (propio o alquilado)', 'carro'], ['app', 'Uber o taxi', 'celular'], ['onibus', 'Colectivo', 'onibus'], ['pe', 'A pie o en bici', 'pessoa']] },
  base: { tit: '¿Dónde te hospedás?', ops: [['norte', 'Norte de la Isla'], ['leste', 'Este y Lagoa'], ['sul', 'Sur de la Isla'], ['centro', 'Centro'], ['continente', 'São José / Continente'], ['palhoca', 'Palhoça'], ['gcr', 'Gob. Celso Ramos'], ['naosei', 'Todavía no sé']] },
  horario: { tit: '¿A qué hora arrancás el día?', ops: [['cedo', 'Temprano: playa antes de las 9', 'sol'], ['normal', 'Ni muy temprano ni muy tarde', 'relogio'], ['tarde', 'Me gusta dormir', 'lua']] },
};
export const PASSOS = [['grupo', 'criancas'], ['ritmo', 'finde'], ['objetivo', 'gostos'], ['transporte', 'base'], ['horario']];

// Centro aproximado de cada zona de hospedagem (para pesar a distância até a praia).
export const CENTRO_ZONA = {
  norte: { lat: -27.45, lon: -48.45 }, leste: { lat: -27.60, lon: -48.45 }, sul: { lat: -27.70, lon: -48.50 }, centro: { lat: -27.595, lon: -48.55 },
  continente: { lat: -27.60, lon: -48.63 }, palhoca: { lat: -27.85, lon: -48.62 }, gcr: { lat: -27.33, lon: -48.56 },
};

export const temPerfil = () => !!prefs.viagem?.feito;

// Fim de semana pelo relógio de Florianópolis (UTC−3).
const fimDeSemana = (agora = new Date()) => { const d = new Date(agora.getTime() - 3 * 36e5).getUTCDay(); return d === 0 || d === 6; };

// Tudo o que os motores precisam, já resolvido (ritmo do fim de semana, carro, crianças pequenas).
export function optsPerfil(agora = new Date()) {
  const v = prefs.viagem || {};
  let ritmo = v.ritmo || null;
  if (ritmo && fimDeSemana(agora)) {
    if (v.finde === 'tranquilo') ritmo = ritmo === 'agitado' ? 'equilibrado' : 'calmo';
    if (v.finde === 'movido') ritmo = ritmo === 'calmo' ? 'equilibrado' : 'agitado';
  }
  const transporte = v.transporte || null;
  const carro = transporte ? ['carro', 'app'].includes(transporte) : (prefs.carro || 'sim') === 'sim';
  return {
    perfil: prefs.perfil && prefs.perfil !== 'todos' ? prefs.perfil : null,
    carro, transporte, ritmo, objetivo: v.objetivo || null,
    gostos: new Set(v.gostos || []), pequenos: (v.criancas || []).some((x) => x === 'bebes' || x === 'chicos'),
    base: v.base && v.base !== 'naosei' ? v.base : null, horario: v.horario || null,
  };
}

// Estilo de roteiro que combina com o perfil (a pessoa ainda pode trocar na tela).
export function estiloSugerido() {
  const o = optsPerfil();
  if (o.objetivo === 'descansar' || o.ritmo === 'calmo') return 'tranquilo';
  if (o.gostos.has('natureza') || o.gostos.has('surf')) return 'aventura';
  if (o.objetivo === 'conhecer' || o.gostos.has('gastronomia')) return 'sabores';
  return 'clasico';
}
