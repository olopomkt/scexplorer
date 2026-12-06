// Roteiro por regras (sem IA). O dia tem 5 momentos; o tempo decide o modo; cada momento pontua os lugares do
// catálogo pelo horário, estilo, PERFIL (família, casal, sozinho, amigos), carro, zona e distância da parada anterior.
// "variante" gera opções diferentes de forma estável (mesmos dados → mesmo roteiro). Vários dias: sem repetir lugar.
import { distKm } from '../conteudo/lugares.js';
import { CATALOGO, CATS_NOITE } from '../conteudo/catalogo.js';
import { CENTRO_ZONA } from './perfil.js';

export const ESTILOS = {
  clasico: { es: 'Clásico', pt: 'Clássico', en: 'Classic', tags: ['familia', 'agitado', 'gastronomico', 'romantico'] },
  tranquilo: { es: 'Tranquilo', pt: 'Tranquilo', en: 'Relaxed', tags: ['tranquilo', 'familia', 'romantico'] },
  aventura: { es: 'Aventura', pt: 'Aventura', en: 'Adventure', tags: ['aventura', 'surf'] },
  sabores: { es: 'Sabores', pt: 'Sabores', en: 'Flavors', tags: ['gastronomico', 'romantico'] },
};
export const ZONAS_DIA = ['norte', 'leste', 'sul', 'centro', 'palhoca', 'gcr'];

// papel do lugar no dia
const papel = (l) => (l.tipo === 'praia' ? 'praia' : l.grupos?.includes('noite') && CATS_NOITE.includes(l.cat) ? 'noite' : l.grupos?.includes('comer') || l.tipo === 'gastronomia' ? 'comer' : 'passeio');
const SO_LANCHE = ['cafe', 'sorvete-acai'];
const comoLugar = (l) => ({ ...l, papel: papel(l), momentos: l.momentos || (l.tipo === 'praia' ? ['manha', 'tarde'] : ['manha', 'tarde']), chuva: !!l.chuva, tags: l.tags || [], perfis: l.perfis || [] });
const TODOS = CATALOGO.filter((l) => !l.grupos.includes('escapada')).map(comoLugar);

// número estável por (variante, id) para variar as opções sem sorteio
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };

function aceita(l, mom, chuva, perfil) {
  if (chuva && !l.chuva) return false;
  if ((l.tags || []).includes('naturista')) return false;
  if (l.acesso === 'barco') return false;
  if (perfil === 'familia' && (['balada', 'beach-club'].includes(l.cat) || (l.dificuldade === 'dificil'))) return false;
  if (mom === 'manha') return (l.papel === 'praia' && !chuva) || (l.papel === 'passeio' && l.momentos.includes('manha')) || (l.cat === 'cafe');
  if (mom === 'almoco') return l.papel === 'comer' && !SO_LANCHE.includes(l.cat) && (l.momentos.includes('almoco') || !l.momentos.length);
  if (mom === 'tarde') return (l.papel === 'praia' && !chuva) || (l.papel === 'passeio' && l.momentos.includes('tarde')) || (l.cat === 'sorvete-acai');
  if (mom === 'por') return !!l.oeste || ['mirante', 'passeio'].includes(l.cat) || (l.momentos.includes('por') && l.papel !== 'noite');
  if (mom === 'noite') return (l.papel === 'comer' && l.momentos.includes('noite') && !SO_LANCHE.includes(l.cat)) || l.papel === 'noite' || (l.papel === 'passeio' && l.momentos.includes('noite'));
  return false;
}

// dia = { data, prob, mm, uv, max } · por = "18:49" · zona = região de foco (opcional) · evitar = ids já usados
export function montarRoteiro({ dia, estilo = 'clasico', por = '18:50', chuvaForcada = false, perfil = null, carro = true, zona = null, variante = 0, evitar = null,
  ritmo = null, gostos = null, horario = null, base = null, pequenos = false } = {}) {
  const G = gostos || new Set();
  const inicioManha = horario === 'cedo' ? 8 * 60 : horario === 'tarde' ? 10 * 60 + 30 : 9 * 60;
  const chuva = chuvaForcada || (dia && (dia.prob >= 50 || dia.mm >= 5));
  const uvAlto = dia && dia.uv >= 8;
  const tags = ESTILOS[estilo]?.tags || ESTILOS.clasico.tags;
  const usados = new Set(evitar || []);
  const [ph, pm] = (por || '18:50').split(':').map(Number);
  const porMin = ph * 60 + pm;
  const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const momentos = chuva
    ? [['manha', Math.max(9 * 60 + 30, inicioManha)], ['almoco', 12 * 60 + 30], ['tarde', 15 * 60], ['noite', 19 * 60 + 30]]
    : [['manha', inicioManha], ['almoco', horario === 'tarde' ? 13 * 60 : 12 * 60 + 30], ['tarde', 15 * 60 + 30], ['por', porMin - 40], ['noite', 20 * 60 + 30]];
  const paradas = [];
  let anterior = null;
  for (const [mom, min] of momentos) {
    let melhor = null, melhorP = -Infinity;
    for (const l of TODOS) {
      if (usados.has(l.id) || usados.has(l.nome)) continue;
      if (!carro && (l.regiao === 'palhoca' || l.regiao === 'gcr')) continue;
      if (!aceita(l, mom, chuva, perfil)) continue;
      let p = 10;
      p += tags.filter((x) => l.tags.includes(x)).length * 6;
      if (l.papel === 'praia') p += (l.pop || 0.5) * 8 * (estilo === 'tranquilo' ? -0.5 : 1);
      if (l.top) p += 5;
      if (mom === 'tarde' && uvAlto && l.papel === 'praia') p -= 6; // sol forte à tarde: menos praia, mais sombra
      if (mom === 'por' && l.oeste) p += 12;
      if (estilo === 'aventura' && (['trilha', 'cachoeira', 'aventura', 'natureza'].includes(l.cat) || l.segredo)) p += 10;
      if (estilo === 'sabores' && l.papel === 'comer') p += 10;
      if (estilo === 'tranquilo' && l.papel === 'noite') p -= 8;
      if (chuva && mom === 'tarde') p += l.papel === 'passeio' ? 10 : l.cat === 'sorvete-acai' ? -8 : 0; // chuva: tarde em museu/mercado, não sorveteria
      // perfil
      if (perfil && l.perfis.includes(perfil)) p += 8;
      if (perfil === 'familia') { if (l.criancas || l.tags.includes('familia') || l.grupos.includes('familia')) p += 9; if (l.papel === 'noite') p -= 15; if (l.acesso === 'trilha') p -= 8; }
      if (perfil === 'casal') { if (l.tags.includes('romantico') || l.oeste) p += 6; if (l.cat === 'balada') p -= 4; }
      if (perfil === 'amigos') { if (l.papel === 'noite' || l.tags.includes('agitado')) p += 6; }
      if (perfil === 'sozinho') { if (l.segredo || ['trilha', 'mirante', 'cultura'].includes(l.cat) || l.cat === 'cafe') p += 5; }
      // perfil de viagem: gostos, ritmo, crianças pequenas e onde a pessoa se hospeda (1ª parada perto da base)
      if (G.has('praia') && l.papel === 'praia') p += 4;
      if (G.has('natureza') && ['trilha', 'cachoeira', 'natureza', 'mirante', 'parque'].includes(l.cat)) p += 6;
      if (G.has('gastronomia') && l.papel === 'comer') p += 5;
      if (G.has('noite') && l.papel === 'noite') p += 6;
      if (G.has('cultura') && l.cat === 'cultura') p += 7;
      if (G.has('fotos') && (l.cat === 'mirante' || l.oeste)) p += 6;
      if (G.has('escondidos') && l.segredo) p += 6;
      if (G.has('surf') && l.tags.includes('surf')) p += 6;
      if (ritmo === 'calmo' && (l.papel === 'noite' || l.tags.includes('agitado'))) p -= 6;
      if (ritmo === 'agitado' && (l.papel === 'noite' || l.tags.includes('agitado'))) p += 4;
      if (pequenos && (l.acesso === 'trilha' || l.dificuldade === 'dificil')) p -= 12;
      if (base && !anterior && !zona && CENTRO_ZONA[base]) p -= distKm(CENTRO_ZONA[base], l) * (carro ? 0.3 : 0.9);
      // zona de foco (o dia gira em torno dela) e distância
      if (zona && l.regiao === zona) p += anterior ? 6 : 14;
      if (anterior) p -= distKm(anterior, l) * (carro ? 0.9 : 1.8);
      p += (hash(`${variante}:${l.id}`) - 0.5) * (variante ? 16 : 2);
      if (p > melhorP) { melhorP = p; melhor = l; }
    }
    if (!melhor) { paradas.push({ momento: mom, hora: fmt(min), vazio: true }); continue; }
    usados.add(melhor.id); usados.add(melhor.nome);
    paradas.push({ momento: mom, hora: fmt(min), lugar: melhor, km: anterior ? Math.round(distKm(anterior, melhor)) : null });
    anterior = melhor;
  }
  return { chuva, estilo, perfil, zona, paradas, usados };
}

// Viagem de vários dias: um dia por zona (variando a ordem pela opção), sem repetir lugar.
export function montarViagem({ nDias = 3, dias = [], astro = {}, estilo, perfil, carro = true, variante = 0, ...extra } = {}) {
  const zonas = (carro ? ZONAS_DIA : ['norte', 'leste', 'centro', 'sul']);
  let ordem = zonas.map((_, i) => zonas[(i + variante) % zonas.length]);
  // na opção A, o 1º dia começa pela zona onde a pessoa se hospeda
  if (!variante && extra.base && ordem.includes(extra.base)) ordem = [extra.base, ...ordem.filter((z) => z !== extra.base)];
  const evitar = new Set();
  const out = [];
  for (let i = 0; i < nDias; i++) {
    const zona = ordem[i % ordem.length];
    const r = montarRoteiro({ ...extra, dia: dias[i], estilo, perfil, carro, zona, variante: variante + i, evitar, por: i === 0 ? astro.por : astro.amanha?.por || astro.por });
    for (const id of r.usados) evitar.add(id);
    out.push({ ...r, zona, dia: dias[i] || null });
  }
  return out;
}
