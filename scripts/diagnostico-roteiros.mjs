// Diagnóstico da base de lugares e do motor de roteiros (Fase 1 da pesquisa de 12/2026).
// Mede a cobertura por região, cidade, categoria, perfil, momento, chuva e crianças; os campos que faltam;
// e roda o motor numa grade de combinações procurando sequências ruins. Sem rede, sem DOM.
// Uso: node scripts/diagnostico-roteiros.mjs [--json saida.json] [--motor <pasta src de outra versão>]
//   --motor: roda a base e o motor de OUTRA cópia do app (ex.: um `git worktree` do commit anterior) com as
//   mesmas regras de medida, para comparar antes × depois.
import './_shim-navegador.mjs';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { municipioDe } from '../src/dados/municipio.js';
import FACES from '../src/conteudo/praias-face.js';
import { vePorDoSol, distRota } from '../src/motor/geo.js';
import { abertoAs } from '../src/motor/horario.js';

const im = process.argv.indexOf('--motor');
const SRC = im > 0 ? pathToFileURL(resolve(process.argv[im + 1])).href.replace(/\/?$/, '/') : new URL('../src/', import.meta.url).href;
const { CATALOGO } = await import(`${SRC}conteudo/catalogo.js`);
// distância de carro aproximada (pela ponte quando a perna troca de lado), a mesma para as duas versões
const distKm = distRota;
const R = await import(`${SRC}motor/roteiro.js`);
const { montarRoteiro, montarViagem, ESTILOS } = R;
const conta = (arr) => arr.reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), {});
const ordena = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]));

// ---------- 1. a base ----------
const base = CATALOGO.filter((l) => !l.grupos.includes('escapada'));
const cidadeDe = (l) => l.cidade || municipioDe(l.lat, l.lon) || 'fora';
const continenteFloripa = (l) => cidadeDe(l) === 'Florianópolis' && l.lon < -48.563 && l.lat > -27.64;
// lado da ponte: a mesma regra do motor (geo.ladoDe); lugar fora dos 5 contornos (ilhas, mar) fica na Ilha
const lado = (l) => { const c = municipioDe(l.lat, l.lon); return !c || c === 'Florianópolis' ? (continenteFloripa(l) ? 'continente' : 'ilha') : 'continente'; };
const OUTDOOR = new Set(['praia', 'trilha', 'mirante', 'parque', 'natureza', 'cachoeira', 'ilha', 'aventura', 'barco']);
const ehAoArLivre = (l) => OUTDOOR.has(l.cat) || OUTDOOR.has(l.tipo) || l.cobertura === 'ar-livre';

const chaves = conta(base.flatMap((l) => Object.keys(l)));
const faltam = (k) => base.filter((l) => l[k] == null || (Array.isArray(l[k]) && !l[k].length)).length;
const nlug = base.length;
const resumoBase = {
  total: nlug,
  escapadas: CATALOGO.length - nlug,
  porRegiao: ordena(conta(base.map((l) => l.regiao))),
  porCidade: ordena(conta(base.map(cidadeDe))),
  porLocalidadeFora: {},
  porCategoria: ordena(conta(base.map((l) => l.cat))),
  porPerfil: ordena(conta(base.flatMap((l) => (l.perfis?.length ? l.perfis : ['(sem perfil)'])))),
  porMomento: ordena(conta(base.flatMap((l) => (l.momentos?.length ? l.momentos : ['(sem momento)'])))),
  chuvaSim: base.filter((l) => l.chuva).length,
  chuvaSimMasAoArLivre: base.filter((l) => l.chuva && ehAoArLivre(l)).map((l) => l.id),
  chuvaPorCidade: ordena(conta(base.filter((l) => l.chuva).map(cidadeDe))),
  criancas: base.filter((l) => l.criancas || l.grupos.includes('familia') || (l.tags || []).includes('familia')).length,
  conferidoFalse: base.filter((l) => l.conferido === false).length,
  semFonte: base.filter((l) => !l.fonte && l.conferido === false).length,
  semFonteTotal: faltam('fonte'),
  semHorario: faltam('horario'),
  semPreco: base.filter((l) => l.tipo !== 'praia' && !l.preco).length,
  semCuidado: faltam('cuidado'),
  semDuracao: faltam('duracao'),
  semMomentos: faltam('momentos'),
  semPerfis: faltam('perfis'),
  praiasSemFace: base.filter((l) => l.tipo === 'praia' && FACES[l.id] == null && l.face == null).map((l) => l.id),
  chaves: ordena(chaves),
};
// localidades-chave da Grande Florianópolis fora da Ilha
const LOCAIS = {
  'São José (centro/Kobrasol/Campinas)': (l) => cidadeDe(l) === 'São José',
  'Palhoça · Pinheira': (l) => /pinheira/i.test(`${l.nome} ${l.bairro || ''} ${l.id}`),
  'Palhoça · Guarda do Embaú': (l) => /guarda|emba[uú]/i.test(`${l.nome} ${l.bairro || ''} ${l.id}`),
  'Palhoça · Pedra Branca': (l) => /pedra ?branca/i.test(`${l.nome} ${l.bairro || ''} ${l.id}`),
  'Biguaçu': (l) => cidadeDe(l) === 'Biguaçu',
  'Gov. Celso Ramos · Ganchos': (l) => /ganchos/i.test(`${l.nome} ${l.bairro || ''} ${l.id}`),
  'Gov. Celso Ramos · Palmas': (l) => /palmas/i.test(`${l.nome} ${l.bairro || ''} ${l.id}`),
  'Gov. Celso Ramos · Armação da Piedade': (l) => /piedade/i.test(`${l.nome} ${l.bairro || ''} ${l.id}`),
};
for (const [k, f] of Object.entries(LOCAIS)) {
  const l = base.filter(f);
  resumoBase.porLocalidadeFora[k] = { total: l.length, chuva: l.filter((x) => x.chuva).length, comer: l.filter((x) => x.grupos.includes('comer')).length, praias: l.filter((x) => x.tipo === 'praia').length };
}

// ---------- 2. o motor ----------
const ESTADO_SUL = (data) => ({ clima: { horas: Array.from({ length: 24 }, (_, h) => ({ t: `${data}T${String(h).padStart(2, '0')}:00:00-03:00`, vento: 32, rajada: 50, grau: 190, dir: 'S', prob: 10, mm: 0 })) } });
const hoje = '2027-01-15';
const DIA_SOL = { data: hoje, prob: 10, mm: 0, uv: 11, max: 30, por: '19:12' };
const DIA_CHUVA = { data: hoje, prob: 85, mm: 18, uv: 4, max: 24, por: '19:12' };
const DIA_SUL = { data: hoje, prob: 15, mm: 0, uv: 9, max: 25, por: '19:12', vento_max: 32 };
const min = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const PERFIS = [null, 'familia', 'casal', 'sozinho', 'amigos'];
const BASES = [null, 'norte', 'leste', 'sul', 'centro', 'continente', 'palhoca', 'gcr'];

const problemas = { idaVolta: 0, pontePico: 0, almocoForaHora: 0, almocoNaoRefeicao: 0, jantarCedo: 0, repetidas: 0, mesmoPontoMesmoPapel: 0,
  marAbertoVentoSul: 0, porLadoErrado: 0, chuvaAoArLivre: 0, trilhaTarde: 0, pernaLonga: 0, vazios: 0, fechado: 0 };
const exemplos = Object.fromEntries(Object.keys(problemas).map((k) => [k, []]));
const anota = (k, ex) => { problemas[k]++; if (exemplos[k].length < 4) exemplos[k].push(ex); };
let nRoteiros = 0, kmTotal = 0, nDiasTotal = 0;
const zonaMacro = (l) => { const c = cidadeDe(l); if (c !== 'Florianópolis') return c; if (continenteFloripa(l)) return 'Fpolis continente'; return l.regiao === 'centro' ? (l.lat > -27.62 ? 'baia-norte' : 'baia-sul') : l.regiao; };
const marAberto = (l) => l.tipo === 'praia' && l.mar === 'aberto';
const faceDe = (l) => FACES[l.id] ?? l.face ?? null;
const difAng = (a, b) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return d > 180 ? 360 - d : d; };
const praiaOeste = (l) => { const f = faceDe(l); return f != null && f >= 200 && f <= 340; };

function examinar(r, rotulo, { ventoSul = false, data = hoje } = {}) {
  nRoteiros++;
  const ps = r.paradas.filter((p) => !p.vazio);
  r.paradas.filter((p) => p.vazio).forEach((p) => anota('vazios', `${rotulo}: ${p.momento} ${p.hora}`));
  const nomes = new Set();
  let km = 0;
  ps.forEach((p, i) => {
    const l = p.lugar, ant = ps[i - 1]?.lugar, seg = ps[i + 1]?.lugar;
    const nm = l.nome.toLowerCase();
    if (nomes.has(nm)) anota('repetidas', `${rotulo}: ${l.nome}`);
    nomes.add(nm);
    if (ant) {
      const d = distKm(ant, l); km += d;
      if (d > 30) anota('pernaLonga', `${rotulo}: ${ant.nome} → ${l.nome} (${Math.round(d)} km)`);
      const h = min(p.hora);
      const pico = (h >= 7 * 60 && h <= 9 * 60 + 45) || (h >= 17 * 60 && h <= 19 * 60 + 45);
      if (lado(ant) !== lado(l) && pico) anota('pontePico', `${rotulo}: ${p.hora} ${ant.nome} → ${l.nome}`);
      if (d < 0.4 && ant.papel === l.papel) anota('mesmoPontoMesmoPapel', `${rotulo}: ${ant.nome} + ${l.nome}`);
    }
    // ida e volta: sair de A, ir longe até B (8 km ou mais) e voltar para perto de A (o caminho A→B→C é mais que
    // o dobro do direto A→C), ou voltar para a mesma zona de onde saiu
    if (ant && seg) {
      const ab = distKm(ant, l), bc = distKm(l, seg), ac = distKm(ant, seg);
      const z0 = zonaMacro(ant), z1 = zonaMacro(l), z2 = zonaMacro(seg);
      if (ab >= 8 && bc >= 8 && (ab + bc > 2 * ac + 6 || (z0 === z2 && z1 !== z0))) anota('idaVolta', `${rotulo}: ${ant.nome} → ${l.nome} → ${seg.nome} (${Math.round(ab)}+${Math.round(bc)} km; direto ${Math.round(ac)})`);
    }
    const h = min(p.hora);
    if (p.momento === 'almoco') {
      if (h < 13 * 60 || h > 14 * 60 + 30) anota('almocoForaHora', `${rotulo}: almoço às ${p.hora}`);
      if (['cafe', 'sorvete-acai'].includes(l.cat) || l.papel !== 'comer') anota('almocoNaoRefeicao', `${rotulo}: ${l.nome} (${l.cat})`);
    }
    if (p.momento === 'noite' && l.papel === 'comer' && h < 20 * 60 + 30) anota('jantarCedo', `${rotulo}: jantar às ${p.hora}`);
    if (ventoSul && marAberto(l)) { const f = faceDe(l); if (f == null || difAng(190, f) < 75) anota('marAbertoVentoSul', `${rotulo}: ${l.nome} (face ${f})`); }
    if (p.momento === 'por' && !vePorDoSol(l)) anota('porLadoErrado', `${rotulo}: ${l.nome} (${l.cat}${l.tipo === 'praia' ? `, face ${faceDe(l)}` : ''})`);
    if ((p.chuva ?? r.chuva) && ehAoArLivre(l)) anota('chuvaAoArLivre', `${rotulo}: ${l.nome} (${l.cat})`);
    if (l.cat === 'trilha' && l.dificuldade !== 'facil' && h >= 14 * 60) anota('trilhaTarde', `${rotulo}: ${l.nome} às ${p.hora}`);
    // horário de funcionamento do catálogo (motor/horario.js): chegar fechado ou a menos de 45 min de fechar
    if (abertoAs(l, data, h, 45)?.aberto === false) anota('fechado', `${rotulo}: ${p.hora} ${l.nome} (${l.horario?.texto})`);
  });
  kmTotal += km; nDiasTotal++;
}

const NV = process.argv.includes('--rapido') ? 1 : 3; // --rapido: só a opção A (para o npm test)
for (const estilo of Object.keys(ESTILOS)) for (const perfil of PERFIS) for (const carro of [true, false]) for (const base0 of BASES) for (let v = 0; v < NV; v++) {
  const extra = { estilo, perfil, carro, base: base0, variante: v * 7 };
  const tag = `${estilo}/${perfil || 'todos'}/${carro ? 'auto' : 'sem auto'}/${base0 || '-'}/v${v}`;
  examinar(montarRoteiro({ ...extra, dia: DIA_SOL, por: DIA_SOL.por }), `sol ${tag}`);
  examinar(montarRoteiro({ ...extra, dia: DIA_CHUVA, por: DIA_CHUVA.por }), `chuva ${tag}`);
  examinar(montarRoteiro({ ...extra, dia: DIA_SUL, por: DIA_SUL.por, estado: ESTADO_SUL(hoje) }), `vento sul ${tag}`, { ventoSul: true });
}
// semana inteira (seg a dom), com e sem chuva: lugar fechado no dia da semana (museu na segunda, shopping no domingo)
const SEMANA = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17'];
for (const data of SEMANA) for (const perfil of PERFIS) for (const base0 of BASES) {
  const tag = `${data} ${perfil || 'todos'}/${base0 || '-'}`;
  examinar(montarRoteiro({ dia: { ...DIA_CHUVA, data }, por: DIA_CHUVA.por, perfil, base: base0 }), `semana chuva ${tag}`, { data });
  examinar(montarRoteiro({ dia: { ...DIA_SOL, data }, por: DIA_SOL.por, perfil, base: base0 }), `semana sol ${tag}`, { data });
}
// repetição de um dia para o outro: a pessoa abre "Hoy" (opção A) 7 dias seguidos com o mesmo tempo bom; a tela
// passa como `recentes` os lugares dos roteiros dos 3 dias anteriores (o motor antigo ignora o parâmetro)
let repDia = 0, totDia = 0;
for (const perfil of PERFIS) for (const base0 of BASES) {
  const hist = [];
  for (const data of SEMANA) {
    const r = montarRoteiro({ dia: { ...DIA_SOL, data }, por: DIA_SOL.por, perfil, base: base0, recentes: hist.slice(-3).flat() });
    const ids = r.paradas.filter((p) => p.lugar).map((p) => p.lugar.id);
    if (hist.length) { repDia += ids.filter((x) => hist.at(-1).includes(x)).length; totDia += ids.length; }
    hist.push(ids);
  }
}
// viagens de vários dias: repetição entre dias e mesmo ponto em dias diferentes
let repetidasViagem = 0; const exViagem = [];
for (const estilo of Object.keys(ESTILOS)) for (const perfil of PERFIS) for (const carro of [true, false]) for (const nDias of [3, 5]) for (const v of [0, 1, 2].slice(0, NV)) {
  const dias = Array.from({ length: nDias }, (_, i) => ({ ...(i === 1 ? DIA_CHUVA : DIA_SOL), data: `2027-01-${15 + i}` }));
  const viagem = montarViagem({ nDias, dias, astro: { por: '19:12' }, estilo, perfil, carro, variante: v });
  const vistos = new Map();
  viagem.forEach((r, i) => {
    examinar(r, `viagem ${nDias}d ${estilo}/${perfil || 'todos'}/${carro ? 'auto' : 'sem auto'}/v${v} dia ${i + 1}`, { data: dias[i].data });
    for (const p of r.paradas.filter((x) => !x.vazio)) {
      const chave = `${p.lugar.papel}@${p.lugar.lat.toFixed(3)},${p.lugar.lon.toFixed(3)}`;
      const nm = p.lugar.nome.toLowerCase();
      for (const [k, dia] of vistos) if (dia !== i && (k === nm || k === chave)) { repetidasViagem++; if (exViagem.length < 4) exViagem.push(`${nDias}d v${v}: ${p.lugar.nome} (dia ${dia + 1} e ${i + 1})`); }
      vistos.set(nm, i); vistos.set(chave, i);
    }
  });
}

const repeticaoDiaADia = Math.round((repDia / (totDia || 1)) * 100);
const saida = { base: resumoBase, motor: { roteiros: nRoteiros, kmMedioPorDia: Math.round((kmTotal / nDiasTotal) * 10) / 10, problemas, repetidasEntreDias: repetidasViagem, repeticaoDiaADia, exemplos: { ...exemplos, repetidasEntreDias: exViagem } } };
const i = process.argv.indexOf('--json');
if (i > 0) writeFileSync(process.argv[i + 1], JSON.stringify(saida, null, 2));
const b = resumoBase;
console.log(`BASE: ${b.total} lugares (+${b.escapadas} escapadas) · chuva ${b.chuvaSim} · crianças ${b.criancas} · conferido:false ${b.conferidoFalse} · sem horário ${b.semHorario}`);
console.log('  região:', JSON.stringify(b.porRegiao));
console.log('  cidade:', JSON.stringify(b.porCidade));
console.log('  chuva por cidade:', JSON.stringify(b.chuvaPorCidade));
console.log('  localidades:', JSON.stringify(b.porLocalidadeFora));
console.log(`  chuva:true mas ao ar livre: ${b.chuvaSimMasAoArLivre.length}`);
console.log(`MOTOR: ${nRoteiros} dias · ${saida.motor.kmMedioPorDia} km/dia em linha reta`);
console.log('  problemas:', JSON.stringify({ ...problemas, repetidasEntreDias: repetidasViagem }));
console.log(`  repetição de um dia para o outro ("Hoy", mesmo tempo): ${repeticaoDiaADia}% das paradas`);
