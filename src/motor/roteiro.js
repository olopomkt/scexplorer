// Roteiro por regras (sem IA). O dia tem 5 momentos (6 com chuva); o tempo decide o modo; cada momento pontua os
// lugares do catálogo pelo horário, estilo, PERFIL, carro, zona e pelo DESVIO que causa no caminho do dia.
// Regras da pesquisa de 12/2026 (docs/PESQUISA-LUGARES-2026-12.md):
//  · horário rioplatense: almoço 13h30 e jantar 21h (família com crianças pequenas: 13h e 20h);
//  · o pôr do sol é escolhido PRIMEIRO, num lugar que vê o sol se pôr sobre a água, e vira a âncora do dia: as
//    paradas da manhã e da tarde são as que menos desviam do caminho até lá (acaba a ida e volta);
//  · cruzar a ponte na hora do pico pesa contra; vento de frente e mar grande tiram a praia de mar aberto;
//  · chuva por janela de horas quando há previsão hora a hora (manhã seca, tarde coberta), e plano B coberto
//    por parada quando a chance de chuva é média;
//  · variedade (sem duas paradas da mesma categoria nem dois lugares no mesmo ponto) e trilha só cedo.
// "variante" gera opções diferentes de forma estável (mesmos dados → mesmo roteiro). Vários dias: sem repetir lugar
// nem ponto, e cada dia vai para a zona que combina com o tempo daquele dia.
// Revisão de 16/12/2026 (diagnóstico: 352 paradas em lugar fechado em 2.240 dias, 99% do roteiro igual de um dia
// para o outro, "Hoy" às 15h mostrando a manhã, trânsito ao vivo, vento por zona e alerta do INMET ignorados):
//  · horário de funcionamento (motor/horario.js): lugar fechado na hora da parada não entra (museu na segunda…);
//  · `agora` ({data, min}): no dia de hoje some o que já passou, e o trânsito ao vivo (corredores lentos dos acessos
//    às praias e tempo das rotas a partir do Centro) e o vento de cada zona valem para as próximas ~2 horas;
//  · `recentes` (ids dos roteiros dos últimos dias) e a data na semente: cada dia sai um roteiro diferente;
//  · alerta laranja/vermelho do INMET tira trilha, cachoeira e barco (chuva) ou o mar aberto (vento);
//  · cada parada leva um `motivo` (por que foi escolhida) e o pôr do sol, a hora de sair da parada anterior.
import { CATALOGO, CATS_NOITE } from '../conteudo/catalogo.js';
import { climaNaZona } from './clima-zona.js';
import { CENTRO_ZONA, distKm, distRota, naJanelaPraia, ladoDe, naPonteNoPico, faceDe, vePorDoSol, ventoDoDia, relacaoVentoDia, ondaDoDia, chuvaNaJanela, estiaAs } from './geo.js';
import { FORA_DA_ILHA } from '../conteudo/lugares.js';
import { abertoAs, fechadoNoDia } from './horario.js';
import { CORREDORES } from '../../api/_lib/corredores.mjs';

// Pontas [a, b] dos acessos às praias medidos pelo coletor (CORREDORES com praia: true): a = lado da rodovia, b = lado
// da praia. Lidas da própria lista do coletor (api/_lib/corredores.mjs só tem dados, sem dependência de servidor).
const ACESSOS = Object.fromEntries(CORREDORES.filter((c) => c.praia).map((c) => [c.id, [c.a, c.b]]));
// Destinos das rotas medidas a partir do Centro (coletor: ROTAS). Copiados: o coletor importa o web-push (só servidor);
// se uma rota mudar lá, mudar aqui.
const DESTINOS_ROTAS = {
  jurere: [-27.4400, -48.4960], ingleses: [-27.4370, -48.3960], lagoa: [-27.6030, -48.4680], campeche: [-27.6800, -48.4850],
  guarda: [-27.9000, -48.5900], gcr: [-27.3260, -48.5400], portobelo: [-27.15782, -48.55445], bombinhas: [-27.14744, -48.49916],
};
const VIAS_RUINS = new Set(['pesado', 'parado', 'fechado']);

export const ESTILOS = {
  clasico: { es: 'Clásico', pt: 'Clássico', en: 'Classic', tags: ['familia', 'agitado', 'gastronomico', 'romantico'] },
  tranquilo: { es: 'Tranquilo', pt: 'Tranquilo', en: 'Relaxed', tags: ['tranquilo', 'familia', 'romantico'] },
  aventura: { es: 'Aventura', pt: 'Aventura', en: 'Adventure', tags: ['aventura', 'surf'] },
  sabores: { es: 'Sabores', pt: 'Sabores', en: 'Flavors', tags: ['gastronomico', 'romantico'] },
};
export const ZONAS_DIA = ['norte', 'leste', 'sul', 'centro', 'palhoca', 'gcr', 'continente', 'tijucas', 'portobelo', 'bombinhas'];

// papel do lugar no dia
const papel = (l) => (l.tipo === 'praia' ? 'praia' : l.grupos?.includes('noite') && CATS_NOITE.includes(l.cat) ? 'noite' : l.grupos?.includes('comer') || l.tipo === 'gastronomia' ? 'comer' : 'passeio');
const SO_LANCHE = ['cafe', 'sorvete-acai'];
const AO_AR_LIVRE = new Set(['praia', 'trilha', 'mirante', 'parque', 'natureza', 'cachoeira', 'ilha', 'aventura', 'barco']);
const coberto = (l) => !!l.chuva && l.cobertura !== 'ar-livre' && !AO_AR_LIVRE.has(l.cat) && l.tipo !== 'praia';
const comoLugar = (l) => ({ ...l, papel: papel(l), momentos: l.momentos || ['manha', 'tarde'], chuva: !!l.chuva, tags: l.tags || [], perfis: l.perfis || [], lado: ladoDe(l) });
const TODOS = CATALOGO.filter((l) => !l.grupos.includes('escapada') && Number.isFinite(l.lat)).map(comoLugar);
// zona do roteiro: as regiões do catálogo; São José e Biguaçu viram "continente"
const zonaDe = (l) => l.regiao;

// número estável por (variante, id) para variar as opções sem sorteio
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const trilhaLonga = (l) => l.cat === 'trilha' && l.dificuldade !== 'facil';
const mesmoPonto = (a, b) => distKm(a, b) < 0.2;
const FICA = { fica: true }; // marca da busca: o jantar é no mesmo lugar do pôr do sol

function aceita(l, mom, chuva, perfil) {
  if (chuva && !coberto(l)) return false;
  if ((l.tags || []).includes('naturista')) return false;
  if (l.acesso === 'barco') return false;
  if (perfil === 'familia' && (['balada', 'beach-club'].includes(l.cat) || l.dificuldade === 'dificil')) return false;
  if (mom === 'manha') return (l.papel === 'praia' && !chuva) || (l.papel === 'passeio' && l.momentos.includes('manha')) || (l.cat === 'cafe');
  if (mom === 'almoco') return l.papel === 'comer' && !SO_LANCHE.includes(l.cat) && (l.momentos.includes('almoco') || !l.momentos.length);
  if (mom === 'tarde' || mom === 'fimtarde') {
    if (trilhaLonga(l) || (l.cat === 'trilha' && mom === 'fimtarde')) return false; // trilha puxada só de manhã
    // sorveteria é sobremesa, não programa da tarde: fica no Explorar
    return (l.papel === 'praia' && !chuva) || (l.papel === 'passeio' && l.momentos.includes('tarde')) || (chuva && ['cafe', 'bar'].includes(l.cat) && mom === 'fimtarde');
  }
  // pôr do sol: só onde o sol se põe sobre a água, e nunca onde a volta é por trilha ou barco no escuro
  if (mom === 'por') return vePorDoSol(l) && l.papel !== 'noite' && l.cat !== 'trilha' && !['trilha', 'barco'].includes(l.acesso);
  if (mom === 'noite') return (l.papel === 'comer' && l.momentos.includes('noite') && !SO_LANCHE.includes(l.cat)) || l.papel === 'noite' || (l.papel === 'passeio' && l.momentos.includes('noite'));
  return false;
}

// Horários do dia (minutos). Pesquisa: o argentino almoça entre 13h e 15h e janta a partir das 21h.
function agenda({ horario, pequenos, porMin, chuvaSlot }) {
  const ini = horario === 'cedo' ? 8 * 60 + 30 : horario === 'tarde' ? 10 * 60 + 30 : 9 * 60 + 30;
  const almoco = pequenos ? 13 * 60 : horario === 'cedo' ? 13 * 60 : horario === 'tarde' ? 14 * 60 : 13 * 60 + 30;
  const tarde = horario === 'tarde' ? 16 * 60 : 15 * 60 + 30;
  const jantar = pequenos ? 20 * 60 : 20 * 60 + 30; // tarde para o argentino, antes de a cozinha fechar (~22h)
  const por = porMin - 40; // chegar 40 min antes para a hora dourada
  const m = [['manha', chuvaSlot('manha') ? Math.max(ini, 10 * 60) : ini], ['almoco', almoco], ['tarde', tarde]];
  if (chuvaSlot('por')) m.push(['fimtarde', 18 * 60]); else m.push(['por', por]);
  m.push(['noite', jantar]);
  return m;
}

// Hoje, com o relógio: tira os momentos que já passaram e empurra o que está acontecendo agora para daqui a pouco
// (15 min para sair, de 15 em 15). O pôr do sol nunca passa do horário; cada momento precisa de 45 min antes do próximo.
function cortarPassado(momentos, agoraMin, porMin) {
  const ja = Math.ceil((agoraMin + 15) / 15) * 15;
  const out = [];
  momentos.forEach(([m, mn], i) => {
    const prox = momentos[i + 1]?.[1] ?? 24 * 60;
    const h = Math.max(mn, ja);
    if (m === 'por') { if (h <= porMin - 15) out.push([m, h]); return; }
    if (m === 'noite' && h > 21 * 60 + 30) return; // a cozinha fecha lá pelas 22h
    if (agoraMin <= mn + 90 && h + 45 <= prox) out.push([m, h]);
  });
  return out;
}

// Alerta laranja ou vermelho do INMET que pega o dia (8h–22h): chuva/tempestade e vento.
function alertaInmet(estado, data) {
  if (!data) return null;
  const ini = Date.parse(`${data}T08:00:00-03:00`), fim = Date.parse(`${data}T22:00:00-03:00`);
  const a = (estado?.avisos_inmet || []).filter((x) => ['laranja', 'vermelho'].includes(x.nivel) && Date.parse(x.inicio) <= fim && Date.parse(x.fim) >= ini);
  if (!a.length) return null;
  const ev = a.map((x) => x.evento || '').join(' ');
  return { nivel: a.some((x) => x.nivel === 'vermelho') ? 'vermelho' : 'laranja', chuva: /tempestade|chuva|granizo|ciclone/i.test(ev), vento: /vendaval|vento|ciclone|ressaca/i.test(ev) };
}

// Minutos de viagem aproximados entre duas paradas: 5 min de saída + km na velocidade média do verão (carro 32 km/h,
// ônibus/a pé 18 km/h), +15 se cruza a ponte no pico e + o atraso do trânsito ao vivo, quando há. Múltiplo de 5.
export function minutosDeViagem(a, b, { carro = true, min = null, atraso = 0 } = {}) {
  const km = distRota(a, b);
  let t = 5 + (km / (carro ? 32 : 18)) * 60 + atraso;
  if (min != null && ladoDe(a) !== ladoDe(b) && naPonteNoPico(min)) t += 15;
  return Math.max(5, Math.round(t / 5) * 5);
}

// Ordem de "Mi día": vizinho mais próximo + 2-opt pela distância de carro (pela ponte quando troca de lado). Café vai
// primeiro e o que só funciona de noite vai por último. `inicio` (centro da zona de hospedagem) escolhe o 1º lugar.
export function ordenarPorCaminho(itens, inicio = null) {
  if (itens.length < 3) return [...itens];
  const fase = (l) => { const c = comoLugar(l); return c.cat === 'cafe' ? 0 : c.papel === 'noite' || (c.momentos.length && c.momentos.every((m) => m === 'noite')) ? 2 : 1; };
  const comp = (rota) => rota.reduce((s, x, i) => s + (i ? distRota(rota[i - 1], x) : 0), 0);
  const out = [];
  let ult = inicio;
  for (const f of [0, 1, 2]) {
    const resto = itens.filter((x) => fase(x) === f);
    const grupo = [];
    while (resto.length) {
      const k = ult ? resto.reduce((bi, x, i) => (distRota(ult, x) < distRota(ult, resto[bi]) ? i : bi), 0) : 0;
      ult = resto.splice(k, 1)[0]; grupo.push(ult);
    }
    // 2-opt dentro do grupo (com a parada de antes fixa)
    const antes = out.at(-1) || inicio;
    for (let melhorou = true; melhorou;) {
      melhorou = false;
      for (let i = 0; i < grupo.length - 1; i++) for (let j = i + 1; j < grupo.length; j++) {
        const nova = [...grupo.slice(0, i), ...grupo.slice(i, j + 1).reverse(), ...grupo.slice(j + 1)];
        if (comp([...(antes ? [antes] : []), ...nova]) + 0.05 < comp([...(antes ? [antes] : []), ...grupo])) { grupo.splice(0, grupo.length, ...nova); melhorou = true; }
      }
    }
    out.push(...grupo);
    ult = out.at(-1) || inicio;
  }
  return out;
}

// dia = { data, prob, mm, uv, max, vento_max, por } · por = "18:49" · zona = região de foco (opcional) · evitar = ids já usados
// estado = o estado do app (opcional): horas da previsão (vento e chuva por hora), mar por dia, zonas (vento por zona),
// corredores/rotas (trânsito ao vivo) e avisos do INMET.
// agora = { data: 'AAAA-MM-DD', min } (relógio de Florianópolis): só vale quando dia.data é hoje.
// recentes = ids dos roteiros dos últimos dias (pesam contra: o roteiro muda de um dia para o outro).
export function montarRoteiro({ dia, estilo = 'clasico', por = null, chuvaForcada = false, perfil = null, carro = true, zona = null, variante = 0, evitar = null,
  evitarPontos = null, ritmo = null, gostos = null, horario = null, base = null, pequenos = false, estado = null, agora = null, recentes = null } = {}) {
  estado = climaNaZona(estado, zona || base); // chuva e horas do lugar do roteiro, não do Centro
  const G = gostos || new Set();
  const REC = new Set(recentes || []);
  const data = dia?.data || null;
  // ao vivo: o relógio é do mesmo dia do roteiro; o dado ao vivo vale se foi lido até 2 h antes de agora
  const aoVivo = !!(agora && data && agora.data === data && Number.isFinite(agora.min));
  const agoraTs = aoVivo ? Date.parse(`${data}T${String(Math.floor(agora.min / 60)).padStart(2, '0')}:${String(agora.min % 60).padStart(2, '0')}:00-03:00`) : null;
  const fresco = (iso) => aoVivo && !!iso && Math.abs(agoraTs - Date.parse(iso)) <= 120 * 6e4;
  const perto = (mn) => aoVivo && mn >= agora.min - 30 && mn <= agora.min + 120; // trânsito e vento de agora valem ~2 h
  const inmet = chuvaForcada ? null : alertaInmet(estado, data);
  const chuvaDia = chuvaForcada || !!(dia && (dia.prob >= 50 || dia.mm >= 5));
  // chuva por janela: com horas da previsão, a manhã ou a noite podem estar secas num dia de chuva (e o contrário)
  const JANELAS = { manha: [8, 12], almoco: [12, 15], tarde: [15, 18], por: [17, 20], fimtarde: [17, 20], noite: [20, 23] };
  const porJanela = {};
  for (const [m, [a, b]] of Object.entries(JANELAS)) { const c = chuvaForcada ? true : chuvaNaJanela(estado, dia, a, b); porJanela[m] = c == null ? chuvaDia : c; }
  const chuvaSlot = (m) => porJanela[m];
  const chuva = Object.values(porJanela).some(Boolean) && (chuvaDia || ['manha', 'almoco', 'tarde'].filter(chuvaSlot).length >= 2);
  const talvezChuva = !chuva && !!dia && (dia.prob >= 30 || !!inmet?.chuva); // chance média: cada parada ao ar livre leva um plano B coberto
  const uvAlto = dia && dia.uv >= 8;
  const tags = ESTILOS[estilo]?.tags || ESTILOS.clasico.tags;
  const usados = new Set(evitar || []);
  const pontos = [...(evitarPontos || [])];
  const [ph, pm] = (por || dia?.por || '18:50').split(':').map(Number);
  const porMin = ph * 60 + pm;
  const vento = ventoDoDia(estado, dia);
  const onda = ondaDoDia(estado, dia);
  const fds = dia?.data ? [0, 6].includes(new Date(`${dia.data}T12:00:00-03:00`).getUTCDay()) : false;
  const inicio = base && CENTRO_ZONA[base] ? { ...CENTRO_ZONA[base], lado: ladoDe(CENTRO_ZONA[base]) } : null;
  // sem hospedagem informada e sem zona de foco, o dia é "de Floripa": lugar fora da Ilha (GCR, Palhoça, Continente) perde
  // pontos. Antes, com carro e sem ponto de partida, o aglomerado mais denso (GCR, 34 praias) levava o "Clásico de Floripa"
  // inteiro para fora da Ilha (QA de 16/12/2026). Partir do Centro resolvia, mas tirava a praia do dia de sol.
  const foraDaIlha = !inicio && !zona ? (l) => FORA_DA_ILHA.includes(l.regiao) : () => false;
  const centroZona = zona && CENTRO_ZONA[zona] ? CENTRO_ZONA[zona] : null;
  const momentosDoDia = agenda({ horario, pequenos, porMin, chuvaSlot: (m) => chuvaSlot(m === 'por' ? 'por' : m) });
  const momentos = aoVivo ? cortarPassado(momentosDoDia, agora.min, porMin) : momentosDoDia;
  const desde = momentos.length < momentosDoDia.length ? Math.ceil((agora.min + 15) / 15) * 15 : null;
  const minDe = Object.fromEntries(momentos);
  const pesoKm = carro ? 1.1 : 1.8; // km de carro no verão custam caro (pesquisa: acessos às praias travam)

  // vento que vale para a praia: o da zona dela agora (estado.zonas), se a parada é nas próximas ~2 h; senão o do dia
  const ventoPara = (l, mn) => {
    const z = estado?.zonas?.[l.regiao];
    if (mn != null && perto(mn) && z && z.vento_grau != null && z.vento_kmh != null && (!estado.zonas.lido_em || fresco(estado.zonas.lido_em))) return { grau: z.vento_grau, kmh: z.vento_kmh, zona: true };
    return vento;
  };
  // trânsito ao vivo na perna de → l às mn: acesso de praia lento (chegando ou saindo, conforme o sentido medido) ou
  // rota do Centro até perto de l com atraso (perna longa). Devolve a pior via { via, atraso } ou null.
  const lentidao = (de, l, mn) => {
    if (!carro || !de || !l || !perto(mn)) return null;
    let pior = null;
    const anota = (via, atraso) => { if (!pior || atraso > pior.atraso) pior = { via, atraso }; };
    for (const v of estado?.corredores?.vias || []) {
      const ab = ACESSOS[v.id];
      if (!ab || !fresco(v.lido_em) || !(VIAS_RUINS.has(v.estado) || (v.atraso_min || 0) >= 8)) continue;
      const pa = { lat: ab[0][0], lon: ab[0][1] }, pb = { lat: ab[1][0], lon: ab[1][1] };
      const fora = Math.max(2, distKm(pa, pb) * 0.8); // quem está mais longe que isso da praia passa pelo acesso
      const chega = distKm(pb, l) <= 3 && distKm(pb, de) > fora, sai = distKm(pb, de) <= 3 && distKm(pb, l) > fora;
      // o coletor mede rumo à praia (ida, ou sentido fixo a → b) ou, depois das 15 h nas estradas simples, a volta
      if ((chega && v.sentido !== 'volta') || (sai && v.sentido === 'volta')) anota(v.via, v.atraso_min || 0);
    }
    const rs = estado?.rotas;
    if (rs && fresco(rs.lido_em) && distRota(de, l) >= 8) for (const r of rs.rotas || []) {
      const p = DESTINOS_ROTAS[r.id];
      if (p && (r.atraso_min || 0) >= 10 && distKm({ lat: p[0], lon: p[1] }, l) <= 4) anota(r.nome, r.atraso_min);
    }
    return pior;
  };
  // aberto na hora da parada (lugar com horário no catálogo); sem horário = não se sabe = vale
  const abre = (l, mn) => { const a = abertoAs(l, data, mn, l.papel === 'comer' || l.papel === 'noite' ? 45 : 60); return !a || a.aberto; };
  // alerta do INMET: chuva forte tira o que é perigoso com tempestade; vento tira o barco
  const barrado = (l) => !!inmet && ((inmet.chuva && (['trilha', 'cachoeira', 'barco', 'ilha'].includes(l.cat) || ['trilha', 'barco', 'rio'].includes(l.acesso))) || (inmet.vento && l.cat === 'barco'));

  // nota do lugar NAQUELE momento, sem o caminho (o caminho entra na busca em feixe, abaixo)
  const nota = (l, mom) => {
    let p = 10;
    p += tags.filter((x) => l.tags.includes(x)).length * 6;
    if (l.papel === 'praia') p += (l.pop || 0.5) * 8 * (estilo === 'tranquilo' ? -0.5 : 1);
    if (l.top) p += 5;
    if (mom === 'tarde' && uvAlto && l.papel === 'praia') p -= 6; // sol forte à tarde: menos praia, mais sombra
    if (mom === 'por') p += l.tipo === 'praia' ? 6 : l.oeste ? 10 : 0;
    if (mom === 'manha' && l.cat === 'cafe' && !chuvaSlot('manha')) p -= 6; // dia de sol: a manhã é de praia ou passeio
    if (estilo === 'aventura' && (['trilha', 'cachoeira', 'aventura', 'natureza'].includes(l.cat) || l.segredo)) p += 10;
    if (estilo === 'sabores' && l.papel === 'comer') p += 10;
    if (estilo === 'tranquilo' && l.papel === 'noite') p -= 8;
    if (chuvaSlot(mom) && mom === 'tarde') p += l.papel === 'passeio' ? 10 : l.cat === 'sorvete-acai' ? -8 : 0;
    if (mom === 'fimtarde' && ['bar', 'cafe', 'compras', 'diversao'].includes(l.cat)) p += 6;
    if (!chuvaSlot(mom) && ['compras', 'diversao'].includes(l.cat)) p -= 12; // shopping e diversão coberta são plano de chuva
    if (chuvaSlot(mom) && mom === 'manha' && ['museu', 'cultura'].includes(l.cat)) p += 6; // manhã de chuva: museu abre cedo, shopping só às 10h
    // perfil
    if (perfil && l.perfis.includes(perfil)) p += 8;
    if (perfil === 'familia') { if (l.criancas || l.tags.includes('familia') || l.grupos.includes('familia')) p += 9; if (l.papel === 'noite') p -= 15; if (l.acesso === 'trilha') p -= 8; }
    if (perfil === 'casal') { if (l.tags.includes('romantico') || l.oeste) p += 6; if (l.cat === 'balada') p -= 4; }
    if (perfil === 'amigos') { if (l.papel === 'noite' || l.tags.includes('agitado')) p += 6; }
    if (perfil === 'sozinho') { if (l.segredo || ['trilha', 'mirante', 'cultura'].includes(l.cat) || l.cat === 'cafe') p += 5; }
    // perfil de viagem: gostos, ritmo e crianças pequenas
    if (G.has('praia') && l.papel === 'praia') p += 4;
    if (G.has('natureza') && ['trilha', 'cachoeira', 'natureza', 'mirante', 'parque'].includes(l.cat)) p += 6;
    if (G.has('gastronomia') && l.papel === 'comer') p += 5;
    if (G.has('noite') && l.papel === 'noite') p += 6;
    if (G.has('cultura') && ['cultura', 'museu'].includes(l.cat)) p += 7;
    if (G.has('fotos') && (l.cat === 'mirante' || l.oeste)) p += 6;
    if (G.has('escondidos') && l.segredo) p += 6;
    if (G.has('surf') && l.tags.includes('surf')) p += 6 + (onda != null && onda >= 1 && onda < 2.5 ? 4 : 0);
    if (ritmo === 'calmo' && (l.papel === 'noite' || l.tags.includes('agitado'))) p -= 6;
    if (ritmo === 'agitado' && (l.papel === 'noite' || l.tags.includes('agitado'))) p += 4;
    if (pequenos && (l.acesso === 'trilha' || l.dificuldade === 'dificil')) p -= 12;
    // vento e mar: praia com vento de frente fica picada e com areia voando; mar grande tira o banho de mar aberto
    if (l.papel === 'praia') {
      const vl = ventoPara(l, minDe[mom]);
      const rv = relacaoVentoDia(vl, l);
      if (rv === 'frente') p -= (l.mar === 'aberto' ? 14 : 8) + Math.min(24, vl.kmh * 0.6);
      if (inmet?.vento && l.mar === 'aberto') p -= 15;
      if (l.soPasseio && mom !== 'por') p -= 14; // praia de passeio (água do continente costuma dar imprópria): não é a do banho
      if (rv === 'abrigada') p += 6;
      if (onda != null && l.mar === 'aberto') { if (onda >= 2) p -= perfil === 'familia' || pequenos ? 22 : 10; else if (onda >= 1.5 && (perfil === 'familia' || pequenos)) p -= 12; }
      // lotação: a praia famosa enche à tarde (mais no fim de semana); cedo ela ainda está vazia
      if (mom === 'tarde') p -= (l.pop || 0.5) * (fds ? 7 : 4);
      if (mom === 'manha' && horario === 'cedo') p += (l.pop || 0.5) * 2;
      // o nordeste (vento dominante no verão) entra no fim da manhã e cresce à tarde: mar aberto ao NE fica para a manhã
      const f = faceDe(l);
      if (mom === 'tarde' && l.mar === 'aberto' && f != null && f >= 20 && f <= 110 && (vento.grau == null || vento.grau < 110 || vento.grau > 340)) p -= 4;
    }
    // zona de foco (o dia gira em torno dela; o jantar fica perto do pôr do sol, onde quer que ele seja)
    if (zona && zonaDe(l) === zona) p += mom === 'manha' || mom === 'por' ? 14 : mom === 'noite' ? 0 : 6;
    else if (centroZona && mom !== 'noite') p -= distRota(centroZona, l) * 0.25;
    if (l.conferido === false) p -= 0.5;
    if (foraDaIlha(l)) p -= 12;
    if (REC.has(l.id)) p -= 10; // já esteve no roteiro dos últimos dias: dá lugar a outro
    // a data entra na semente: cada dia do calendário tem a sua opção A (estável para aquela data)
    p += (hash(`${variante}:${data || ''}:${l.id}`) - 0.5) * (variante ? 16 : 4);
    return p;
  };

  const livre = (l) => !usados.has(l.id) && !usados.has(l.nome) && !pontos.some((q) => mesmoPonto(q, l) && (q.papel === l.papel || (q.papel !== 'praia' && l.papel !== 'praia')))
    && !(!carro && FORA_DA_ILHA.includes(l.regiao) && l.regiao !== base && l.regiao !== zona);
  // Candidatos de cada momento: os melhores pela nota e os melhores perto da zona/base (para o caminho ter opção).
  const ref = centroZona || inicio;
  const candidatos = momentos.map(([mom, mn]) => {
    const ok = TODOS.filter((l) => livre(l) && aceita(l, mom, chuvaSlot(mom), perfil) && !barrado(l) && abre(l, mn)).map((l) => ({ l, s: nota(l, mom) }));
    const porNota = [...ok].sort((a, b) => b.s - a.s).slice(0, 10);
    const perto = ref ? [...ok].sort((a, b) => b.s - distRota(ref, b.l) * pesoKm - (a.s - distRota(ref, a.l) * pesoKm)).slice(0, 6) : [];
    return [...new Map([...porNota, ...perto].map((c) => [c.l.id, c])).values()];
  });

  // Custo de ir de `de` até `l` chegando no momento `mom` às `min`: km (×peso do transporte), ponte no pico, almoço
  // a pé da manhã, duas refeições coladas e variedade em relação ao que o dia já tem.
  const passo = (de, l, mom, min, cats) => {
    let c = 0;
    if (de) {
      const d = distRota(de, l);
      c += d * pesoKm * (de === inicio ? 0.6 : 1);
      if (carro && d > 8 && naJanelaPraia(min)) c += (d - 8) * 0.8; // perna longa quando os acessos às praias travam
      if (de.lado && de.lado !== l.lado && naPonteNoPico(min)) c += 25;
      if (mom === 'almoco' && de !== inicio && d <= 1.5) c -= 6;
      if (de.papel === 'comer' && l.papel === 'comer' && d < 0.5) c += 12; // café e almoço colados = manhã perdida
      const le = lentidao(de, l, min); // trânsito de agora: acesso lento pesa (troca a ordem ou a parada)
      if (le) c += Math.min(24, 4 + le.atraso * 0.8);
    }
    if (cats.includes(l.cat)) c += l.cat === 'praia' ? (estilo === 'tranquilo' ? 0 : 5) : 10;
    return c;
  };

  // Busca em feixe: monta o dia inteiro, momento a momento, guardando os 40 melhores caminhos parciais. O caminho
  // conta inteiro (não só a parada seguinte): é isso que tira a ida e volta e põe o jantar perto do pôr do sol.
  let feixe = [{ nota: 0, seq: [], ult: inicio, ids: new Set(), cats: [] }];
  momentos.forEach(([mom, min], i) => {
    const prox = [];
    for (const e of feixe) {
      prox.push({ ...e, seq: [...e.seq, null], nota: e.nota - 30 }); // momento vazio: só se não houver nada
      // pôr do sol num restaurante que serve jantar: fica para jantar ali mesmo (sem voltar à cidade no pico da volta)
      const u = e.ult;
      if (mom === 'noite' && u && u !== inicio && e.seq[i - 1] === u && u.papel === 'comer' && u.momentos.includes('noite') && !SO_LANCHE.includes(u.cat) && abre(u, min)) {
        prox.push({ ...e, seq: [...e.seq, FICA], nota: e.nota + nota(u, 'noite') + 4 });
      }
      for (const { l, s } of candidatos[i]) {
        if (e.ids.has(l.id) || e.ids.has(l.nome) || e.seq.some((q) => q && mesmoPonto(q, l) && (q.papel === l.papel || (q.papel !== 'praia' && l.papel !== 'praia')))) continue;
        // vai e volta: a parada anterior foi um desvio longe do caminho e esta volta para perto da de antes dela
        const ant2 = e.seq.filter((q) => q && q !== FICA).at(-2);
        let zigue = 0;
        if (ant2 && e.ult && e.ult !== inicio) { const ab = distRota(ant2, e.ult), bc = distRota(e.ult, l), ac = distRota(ant2, l); if (ab >= 6 && bc >= 6 && ab + bc > 2 * ac + 4) zigue = (ab + bc - 2 * ac) * 0.6; }
        prox.push({ nota: e.nota + s - passo(e.ult, l, mom, min, e.cats) - zigue, seq: [...e.seq, l], ult: l, ids: new Set([...e.ids, l.id, l.nome]), cats: [...e.cats, l.cat] });
      }
    }
    feixe = prox.sort((a, b) => b.nota - a.nota).slice(0, 40);
  });
  // a volta para casa conta um pouco
  if (inicio) for (const e of feixe) if (e.ult && e.ult !== inicio) e.nota -= distRota(e.ult, inicio) * 0.4 * pesoKm;
  const melhor = feixe.sort((a, b) => b.nota - a.nota)[0];
  const escolhidos = {};
  const ficaParaJantar = melhor.seq.includes(FICA);
  momentos.forEach(([mom], i) => { const l = melhor.seq[i]; if (l && l !== FICA) { escolhidos[mom] = l; usados.add(l.id); usados.add(l.nome); pontos.push(l); } });

  // paradas na ordem do dia, com distância da anterior, alertas e plano B coberto
  const paradas = [];
  let ant = inicio;
  for (const [mom0, min] of momentos) {
    if (mom0 === 'noite' && ficaParaJantar) continue;
    const mom = mom0 === 'por' && ficaParaJantar ? 'porjanta' : mom0; // "Atardecer y cena" no mesmo lugar
    const l = escolhidos[mom0];
    if (!l) { paradas.push({ momento: mom, hora: fmt(min), vazio: true }); continue; }
    const alertas = [];
    const vl = ventoPara(l, min);
    if (ant && ant.lado && ant.lado !== l.lado && naPonteNoPico(min)) alertas.push('ponte');
    if (l.papel === 'praia' && relacaoVentoDia(vl, l) === 'frente') alertas.push('vento');
    if (l.papel === 'praia' && mom === 'manha' && (l.pop || 0) >= 0.85 && fds) alertas.push('cedo');
    if (l.cat === 'trilha' || l.acesso === 'trilha') alertas.push('trilha');
    if (l.acesso === 'rio') alertas.push('rio');
    const transito = ant ? lentidao(ant, l, min) : null;
    if (transito) alertas.push('transito');
    let planoB = null;
    if (talvezChuva && !coberto(l)) {
      planoB = TODOS.filter((x) => coberto(x) && livre(x) && x.papel !== 'noite' && abre(x, min) && (mom === 'almoco' || mom === 'noite' ? x.papel === 'comer' : x.papel !== 'comer' || x.cat === 'mercado'))
        .map((x) => ({ x, d: distRota(l, x) })).filter((o) => o.d <= 12).sort((a, b) => a.d - b.d)[0]?.x || null;
    }
    // hora de sair da parada anterior para chegar ao pôr do sol (quando a viagem é longa o bastante para importar)
    let saida = null;
    if ((mom === 'por' || mom === 'porjanta') && ant && ant !== inicio) {
      const v = minutosDeViagem(ant, l, { carro, min, atraso: transito?.atraso || 0 });
      if (v >= 15) saida = fmt(min - v);
    }
    paradas.push({ momento: mom, hora: fmt(min), lugar: l, km: ant && paradas.some((p) => p.lugar) ? Math.round(distRota(ant, l)) : null, alertas, planoB, chuva: chuvaSlot(mom0), transito, saida, vento: vl });
    ant = l;
  }
  // por que cada parada (uma linha), agora que a sequência está fechada
  const comLugar = paradas.filter((p) => p.lugar);
  comLugar.forEach((p, i) => { p.motivo = motivo(p, comLugar[i - 1]?.lugar || null, comLugar[i + 1]?.lugar || null, i === 0); });
  const estia = chuva ? estiaAs(estado, dia, 8) : null;
  return { chuva, talvezChuva, estilo, perfil, zona, paradas, usados, pontos, vento, onda, estia, desde, acabou: aoVivo && !momentos.length, inmet, aoVivo };

  // { k: código, …variáveis } — a tela traduz (textos-roteiros.js). Ordem: o que é do tempo e do mar primeiro, depois
  // horário, caminho e perfil. Só diz o que o motor de fato usou para escolher.
  function motivo(p, ant0, prox, primeiro) {
    const l = p.lugar, mom = p.momento, mn = minDe[mom === 'porjanta' ? 'por' : mom];
    if (mom === 'porjanta') return { k: 'porjanta' };
    if (mom === 'por') return p.saida ? { k: 'por-saida', h: p.saida } : { k: 'por-oeste' };
    // "bajo techo" só na 1ª parada de chuva; nas outras vale o motivo seguinte (senão o dia inteiro diz a mesma coisa)
    if (p.chuva && coberto(l) && !comLugar.slice(0, comLugar.indexOf(p)).some((x) => x.chuva)) return { k: 'chuva' };
    if (l.papel === 'praia') {
      if (relacaoVentoDia(p.vento, l) === 'abrigada') return { k: 'vento', grau: p.vento.grau };
      if (l.tags.includes('surf') && (G.has('surf') || estilo === 'aventura') && onda != null && onda >= 1 && onda < 2.5) return { k: 'surf', n: Math.round(onda * 10) / 10 };
      if ((perfil === 'familia' || pequenos) && l.mar && l.mar !== 'aberto') return { k: 'calmo' };
      if (mom === 'manha' && (l.pop || 0) >= 0.7) return { k: 'cedo' };
    }
    const a = abertoAs(l, data, mn, 0);
    if (a?.aberto && a.fecha) return { k: 'aberto', h: fmt(a.fecha) };
    const por0 = comLugar.find((x) => x.momento === 'por' || x.momento === 'porjanta')?.lugar;
    if (mom === 'noite' && por0 && distRota(por0, l) <= 3) return { k: 'cena-cerca' };
    if (ant0 && prox && distRota(ant0, prox) >= 5 && distRota(ant0, l) + distRota(l, prox) <= distRota(ant0, prox) + 2) return { k: 'caminho' };
    if (mom === 'almoco' && ant0 && distRota(ant0, l) <= 2) return { k: 'cerca' };
    if (primeiro && inicio && distRota(inicio, l) <= 5) return { k: 'base' };
    if (perfil && l.perfis.includes(perfil)) return { k: 'perfil', p: perfil };
    if (l.segredo) return { k: 'secreto' };
    if (l.top) return { k: 'top' };
    return null;
  }
}

// Nota de uma zona para um dia: chuva → muitos lugares cobertos; vento forte → praias abrigadas dele.
function notaZona(z, dia, estado, perfil) {
  const chuva = !!dia && (dia.prob >= 50 || dia.mm >= 5);
  const daZona = TODOS.filter((l) => l.regiao === z && !(perfil === 'familia' && l.papel === 'noite'));
  if (chuva) return daZona.filter(coberto).length * 2;
  const vento = ventoDoDia(estado, dia);
  const praias = daZona.filter((l) => l.papel === 'praia');
  let s = Math.min(daZona.length, 40) * 0.3 + praias.length * 0.5;
  for (const p of praias) { const r = relacaoVentoDia(vento, p); if (r === 'frente') s -= 1.5; else if (r === 'abrigada') s += 1; }
  if (daZona.some(vePorDoSol)) s += 3;
  return s;
}

// Viagem de vários dias: um dia por zona (a zona que combina com o tempo de cada dia), sem repetir lugar nem ponto.
export function montarViagem({ nDias = 3, dias = [], astro = {}, estilo, perfil, carro = true, variante = 0, estado = null, ...extra } = {}) {
  const zonas = carro ? ZONAS_DIA.filter((z) => TODOS.filter((l) => l.regiao === z).length >= 8) : ['norte', 'leste', 'centro', 'sul'];
  // ordem-base (as opções B e C giram a ordem), e na opção A o 1º dia começa pela zona onde a pessoa se hospeda
  let ordem = zonas.map((_, i) => zonas[(i + variante) % zonas.length]);
  if (!variante && extra.base && ordem.includes(extra.base)) ordem = [extra.base, ...ordem.filter((z) => z !== extra.base)];
  const livres = [...ordem];
  const evitar = new Set();
  const pontos = [];
  const out = [];
  for (let i = 0; i < nDias; i++) {
    const dia = dias[i];
    if (!livres.length) livres.push(...ordem);
    // a zona do dia: a melhor para o tempo daquele dia entre as que faltam, desempate pela ordem da opção
    const zona = livres.map((z, k) => ({ z, s: notaZona(z, dia, estado, perfil) - k * 0.8 })).sort((a, b) => b.s - a.s)[0].z;
    livres.splice(livres.indexOf(zona), 1);
    const por = dia?.por || (i === 0 ? astro.por : astro.amanha?.por || astro.por);
    const r = montarRoteiro({ ...extra, estado, dia, estilo, perfil, carro, zona, variante: variante + i, evitar, evitarPontos: pontos, por });
    for (const id of r.usados) evitar.add(id);
    pontos.push(...r.pontos.filter((p) => !pontos.includes(p)));
    out.push({ ...r, zona, dia: dia || null });
  }
  return out;
}

// Lugares cobertos perto de um ponto, para o Día de lluvia (por zona e perfil). tipo: museu | compras | comer | criancas | noite
// data (opcional): tira o que está fechado o dia inteiro (museu na segunda, feira fora do domingo dela).
export function cobertosPerto({ zona = null, perfil = null, limite = 40, data = null } = {}) {
  const c = zona && CENTRO_ZONA[zona] ? CENTRO_ZONA[zona] : null;
  return TODOS.filter((l) => coberto(l) && !(perfil === 'familia' && ['balada', 'beach-club'].includes(l.cat)) && !fechadoNoDia(l, data))
    .map((l) => ({ l, d: c ? distRota(c, l) : null, s: (l.top ? 6 : 0) + (perfil && l.perfis.includes(perfil) ? 4 : 0) + (perfil === 'familia' && l.criancas ? 5 : 0) }))
    .sort((a, b) => (c ? a.d - a.s * 0.8 - (b.d - b.s * 0.8) : b.s - a.s))
    .slice(0, limite);
}
export { coberto, faceDe };
