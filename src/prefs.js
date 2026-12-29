// Preferências da pessoa, guardadas só neste aparelho (localStorage pode falhar: tudo em try/catch).
const ler = (k, padrao) => { try { const v = localStorage.getItem(k); return v == null ? padrao : JSON.parse(v); } catch { return padrao; } };
const gravar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado */ } };

function idiomaDoAparelho() {
  const l = (globalThis.navigator?.language || 'es').toLowerCase();
  return l.startsWith('pt') ? 'pt' : l.startsWith('en') ? 'en' : 'es';
}

export const prefs = {
  idioma: ler('sce-idioma', null) || idiomaDoAparelho(),
  jaEscolheu: !!ler('sce-idioma', null),
  tema: ler('sce-tema', null), // 'claro' | 'escuro' | null (automático)
  favs: ler('sce-favs', []),
  avisos: { plano: true, praia: true, chuva: true, uv: true, transito: true, mar: true, ...ler('sce-avisos', {}) },
  avisoCidades: ler('sce-avisos-cidades', null), // trânsito no celular: null = a Grande Florianópolis, ou ['saojose', …]
  avisoSilencio: ler('sce-avisos-silencio', true) !== false, // 22h–7h só alerta grave do INMET (avisos-regras.js)
  vistas: ler('sce-dicas-vistas', {}), // id da dica → quando foi mostrada (rotação de 24 h)
  perfil: ler('sce-perfil', null), // 'familia' | 'casal' | 'sozinho' | 'amigos' | 'todos' (decisor e roteiros)
  carro: ler('sce-carro', null), // 'sim' | 'nao'
  moeda: ler('sce-moeda', null), // 'ars' | 'clp' | 'usd' | 'uyu' | 'eur' (conversor)
  lugaresFav: ler('sce-lugares-fav', []), // favoritos de lugares que não são praia (comer, passeios)
  meuDia: ler('sce-meu-dia', []), // ids na ordem do dia montado pela pessoa
  viagem: ler('sce-viagem', null), // perfil de viagem (motor/perfil.js): grupo, ritmo, gostos, transporte, base…
};
// Uma resposta do perfil de viagem. multi = liga/desliga a opção na lista. grupo e transporte também
// atualizam as escolhas antigas (perfil e carro), que o resto do app já lê.
export function salvarViagem(k, v, multi = false) {
  const atual = { ...(prefs.viagem || {}) };
  if (multi) { const l = atual[k] || []; atual[k] = l.includes(v) ? l.filter((x) => x !== v) : [...l, v]; } else atual[k] = v;
  if (k === 'grupo') { prefs.perfil = v; gravar('sce-perfil', v); if (v !== 'familia') delete atual.criancas; }
  if (k === 'transporte') { const c = ['carro', 'app'].includes(v) ? 'sim' : 'nao'; prefs.carro = c; gravar('sce-carro', c); }
  prefs.viagem = atual; gravar('sce-viagem', atual);
}
export function concluirViagem() { prefs.viagem = { ...(prefs.viagem || {}), feito: true }; gravar('sce-viagem', prefs.viagem); }
// Escolhas de viagem que valem para o app todo (decisor, roteiros): guardadas ao tocar no chip.
export function salvarEscolha(k, v) {
  if (k === 'perfil') { prefs.perfil = v; gravar('sce-perfil', v); }
  if (k === 'carro') { prefs.carro = v; gravar('sce-carro', v); }
  if (k === 'moeda') { prefs.moeda = v; gravar('sce-moeda', v); }
}
export function alternarLugarFav(id) {
  prefs.lugaresFav = prefs.lugaresFav.includes(id) ? prefs.lugaresFav.filter((x) => x !== id) : [...prefs.lugaresFav, id];
  gravar('sce-lugares-fav', prefs.lugaresFav);
}
export function alternarMeuDia(id) {
  prefs.meuDia = prefs.meuDia.includes(id) ? prefs.meuDia.filter((x) => x !== id) : [...prefs.meuDia, id];
  gravar('sce-meu-dia', prefs.meuDia);
}
export function adicionarMeuDia(ids) {
  prefs.meuDia = [...prefs.meuDia, ...ids.filter((id) => id && !prefs.meuDia.includes(id))];
  gravar('sce-meu-dia', prefs.meuDia);
}
export function moverMeuDia(id, passo) {
  const l = [...prefs.meuDia], i = l.indexOf(id), j = i + passo;
  if (i < 0 || j < 0 || j >= l.length) return;
  [l[i], l[j]] = [l[j], l[i]]; prefs.meuDia = l; gravar('sce-meu-dia', l);
}

{ // ?idioma=en&tema=claro na URL (útil para testar e para compartilhar)
  const q = new URLSearchParams(globalThis.location?.search || '');
  if (['es', 'pt', 'en'].includes(q.get('idioma'))) { prefs.idioma = q.get('idioma'); prefs.jaEscolheu = true; }
  if (['claro', 'escuro'].includes(q.get('tema'))) prefs.tema = q.get('tema');
}

export function salvarIdioma(l) { prefs.idioma = l; prefs.jaEscolheu = true; gravar('sce-idioma', l); }
export function salvarTema(t) { prefs.tema = t === 'auto' ? null : t; gravar('sce-tema', prefs.tema); }
export function alternarFav(id) {
  prefs.favs = prefs.favs.includes(id) ? prefs.favs.filter((x) => x !== id) : [...prefs.favs, id];
  gravar('sce-favs', prefs.favs);
}
export function salvarAviso(k, v) { prefs.avisos[k] = v; gravar('sce-avisos', prefs.avisos); }
export function salvarCidadesAviso(l) { prefs.avisoCidades = l && l.length ? l : null; gravar('sce-avisos-cidades', prefs.avisoCidades); }
export function salvarSilencio(v) { prefs.avisoSilencio = !!v; gravar('sce-avisos-silencio', prefs.avisoSilencio); }
export function marcarDicasVistas(ids) {
  const agora = Date.now();
  for (const [k, v] of Object.entries(prefs.vistas)) if (agora - v > 864e5) delete prefs.vistas[k];
  for (const id of ids) if (!prefs.vistas[id]) prefs.vistas[id] = agora;
  gravar('sce-dicas-vistas', prefs.vistas);
}

const mq = globalThis.matchMedia?.('(prefers-color-scheme: light)') || { matches: false, addEventListener() {} }; // sem navegador (coletor e testes)
export const temaEfetivo = () => prefs.tema || (mq.matches ? 'claro' : 'escuro');
export function aoMudarTemaDoAparelho(fn) { mq.addEventListener?.('change', () => { if (!prefs.tema) fn(); }); }
