// Métricas do SC Explorer (migration 009): 3 perguntas opcionais do perfil (país, idade, gênero) e a pesquisa de fim
// de temporada (cidades, melhor praia, ajuda do app, NPS 0–10 e estrelas 1–5). Tudo fica no Supabase, protegido por
// RLS (cada um lê e grava só o seu); a planilha de métricas espelha a partir do banco, com o e-mail mascarado.
// Sem a migration no banco (PGRST205/42P01): nada aparece e nada quebra.
import { conta, cliente, contaDisponivel, ehAdmin } from './conta.js';
import { prefs } from '../prefs.js';

export const PAISES = ['AR', 'BO', 'BR', 'CL', 'CO', 'CR', 'CU', 'EC', 'SV', 'GT', 'HN', 'MX', 'NI', 'PA', 'PY', 'PE', 'DO', 'UY', 'VE', 'OUTRO'];
export const GENEROS = ['homem', 'mulher', 'outro', 'nao_dizer'];
export const AJUDA = ['nada', 'pouco', 'normal', 'muito'];
export const CIDADES = [['floripa', 'Florianópolis'], ['saojose', 'São José'], ['palhoca', 'Palhoça'], ['biguacu', 'Biguaçu'], ['gcr', 'Gov. Celso Ramos'],
  ['tijucas', 'Tijucas'], ['portobelo', 'Porto Belo'], ['bombinhas', 'Bombinhas']]; // as 3 últimas exigem a migration 014
const SLUGS = new Set(CIDADES.map(([s]) => s));

export const metricas = {
  uid: null,          // conta a que o estado abaixo se refere
  pronto: false,      // já leu o banco para esta conta
  indisponivel: false, // banco sem a migration 009
  perfil: null,       // { pais, idade, genero } · null = nunca respondeu
  pesquisa: null,     // resposta desta temporada · null = não respondeu
  temporada: null,    // temporada do passe que conta para a pesquisa ('2026-27')
};

// Temporada de verão: dezembro a março. 15/03/2027 → '2026-27'; 20/12/2026 → '2026-27'.
export function temporadaDe(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit' }).formatToParts(d).map((x) => [x.type, +x.value]));
  const ini = p.month >= 7 ? p.year : p.year - 1;
  return `${ini}-${String((ini + 1) % 100).padStart(2, '0')}`;
}

// Quando a pesquisa aparece: no ÚLTIMO dia do passe (faltando ≤ 1 dia) e depois que ele termina (até 60 dias).
// passe = conta.passe (resumirPasse). Devolve a temporada da pesquisa ou null.
export function pesquisaAberta(passe, agora = Date.now()) {
  if (!passe || !passe.acesso_ate) return null;
  const fim = new Date(passe.acesso_ate).getTime();
  if (Number.isNaN(fim)) return null;
  const ultimoDia = passe.estado === 'ativo' && fim - agora <= 864e5;
  const terminou = passe.estado === 'vencido' && agora > fim && agora - fim <= 60 * 864e5;
  return ultimoDia || terminou ? temporadaDe(passe.acesso_ate) : null;
}

// Perguntas do perfil respondidas (pelo menos uma)?
export const perfilRespondido = () => !!metricas.perfil && ['pais', 'idade', 'genero'].some((k) => metricas.perfil[k] != null);

const semTabela = (e) => /PGRST205|PGRST202|42P01|42883|404/.test(`${e?.code} ${e?.message} ${e?.status}`);
const emitir = () => document.getElementById('tela')?.dispatchEvent(new CustomEvent('sce-render', { bubbles: true, detail: { metricas: true } }));

let lendo = null;
// Leitura que falhou (sem internet, 5xx): nova tentativa só depois de ESPERA_FALHA, por um timer único. Sem isso, cada
// falha redesenhava a tela, o redesenho (Início/Perfil) chamava carregarMetricas de novo e o app entrava num laço de
// pedidos e redesenhos enquanto o erro durasse.
const ESPERA_FALHA = 30e3;
let falhou = null, timerFalha = null;
function registrarFalha(uid) {
  falhou = { uid, em: Date.now() };
  if (!timerFalha) timerFalha = setTimeout(() => { timerFalha = null; carregarMetricas(); }, ESPERA_FALHA + 100);
}
/** Lê perfil e pesquisa da conta logada (1x por conta; `forcar` relê). Redesenha a tela quando chega. */
export async function carregarMetricas({ forcar = false } = {}) {
  if (!contaDisponivel() || !conta.usuario) { Object.assign(metricas, { uid: null, pronto: false, perfil: null, pesquisa: null, temporada: null }); return; }
  const uid = conta.usuario.id;
  const temporada = pesquisaAberta(conta.passe) || (ehAdmin() ? temporadaDe(new Date().toISOString()) : null);
  if (!forcar && metricas.uid === uid && metricas.pronto && metricas.temporada === temporada) return;
  if (!forcar && falhou && falhou.uid === uid && Date.now() - falhou.em < ESPERA_FALHA) return;
  if (lendo) return lendo;
  lendo = (async () => {
    let mudou = false;
    try {
      const c = await cliente();
      const [p, q] = await Promise.all([
        c.from('perfil_usuario').select('pais,idade,genero').eq('user_id', uid).maybeSingle(),
        temporada ? c.from('pesquisa_temporada').select('*').eq('user_id', uid).eq('temporada', temporada).maybeSingle() : Promise.resolve({ data: null, error: null }),
      ]);
      if (p.error && semTabela(p.error)) { Object.assign(metricas, { uid, pronto: true, indisponivel: true }); mudou = true; return; }
      if (p.error) { registrarFalha(uid); return; } // estado anterior fica; a tela não muda, então não redesenha
      Object.assign(metricas, { uid, temporada, indisponivel: false, perfil: p.data, pesquisa: q.error ? (metricas.uid === uid ? metricas.pesquisa : null) : q.data, pronto: true });
      falhou = null; mudou = true;
    } catch (e) { console.warn('[metricas]', e); registrarFalha(uid); } finally { lendo = null; if (mudou) emitir(); }
  })();
  return lendo;
}

// Normaliza o que veio da tela (nada fora da lista chega ao banco; o CHECK do banco é a segunda trava).
export function limparPerfil({ pais, idade, genero }) {
  const n = String(idade ?? '').trim() === '' ? null : Number(idade);
  return {
    pais: PAISES.includes(pais) ? pais : null,
    idade: Number.isInteger(n) && n >= 0 && n <= 120 ? n : null,
    genero: GENEROS.includes(genero) ? genero : null,
    idadeInvalida: n !== null && !(Number.isInteger(n) && n >= 0 && n <= 120),
  };
}

/** Grava (upsert) as respostas do perfil. Confere a linha devolvida: RLS que barra devolve 0 linhas sem erro. */
export async function salvarPerfil(dados) {
  const l = limparPerfil(dados);
  if (l.idadeInvalida) return { erro: 'Escribí una edad entre 0 y 120, o dejala vacía.' };
  try {
    const c = await cliente();
    const { data, error } = await c.from('perfil_usuario')
      .upsert({ user_id: conta.usuario.id, pais: l.pais, idade: l.idade, genero: l.genero, idioma: prefs.idioma }, { onConflict: 'user_id' })
      .select('pais,idade,genero');
    if (error || !data?.length) return { erro: semTabela(error) ? 'Esta función todavía no está disponible.' : 'No pudimos guardar. Probá de nuevo.' };
    metricas.perfil = data[0];
    return { ok: true };
  } catch { return { erro: 'Sin conexión. Revisá tu internet y probá de nuevo.' }; }
}

/** Apaga as respostas do perfil (a pessoa muda de ideia: o dado some do banco e, na hora seguinte, da planilha). */
export async function apagarPerfil() {
  try {
    const c = await cliente();
    const { error } = await c.from('perfil_usuario').delete().eq('user_id', conta.usuario.id);
    if (error) return { erro: 'No pudimos borrar. Probá de nuevo.' };
    metricas.perfil = null;
    return { ok: true };
  } catch { return { erro: 'Sin conexión. Revisá tu internet y probá de nuevo.' }; }
}

// Pesquisa completa? Devolve a lista de campos que faltam (na ordem da tela).
export function faltaNaPesquisa(r) {
  const f = [];
  for (const k of ['cidade_mais_ficou', 'cidade_mais_gostou']) if (!SLUGS.has(r[k])) f.push(k);
  if (!r.melhor_praia || !r.melhor_praia_nome) f.push('melhor_praia');
  if (!SLUGS.has(r.cidade_mais_divertida)) f.push('cidade_mais_divertida');
  if (!AJUDA.includes(r.ajuda)) f.push('ajuda');
  if (!(Number.isInteger(r.nps) && r.nps >= 0 && r.nps <= 10)) f.push('nps');
  if (!(Number.isInteger(r.estrelas) && r.estrelas >= 1 && r.estrelas <= 5)) f.push('estrelas');
  return f;
}

/** Grava a pesquisa da temporada (upsert por usuário + temporada: corrigir não duplica). Admin = só pré-visualização. */
export async function salvarPesquisa(r) {
  if (ehAdmin()) return { erro: 'Vista previa de administrador: no se guarda.' };
  const temporada = metricas.temporada || pesquisaAberta(conta.passe);
  if (!temporada) return { erro: 'La encuesta se abre el último día de tu pase.' };
  if (faltaNaPesquisa(r).length) return { erro: 'Respondé todas las preguntas.' };
  try {
    const c = await cliente();
    const linha = { user_id: conta.usuario.id, temporada, idioma: prefs.idioma,
      cidade_mais_ficou: r.cidade_mais_ficou, cidade_mais_gostou: r.cidade_mais_gostou, melhor_praia: r.melhor_praia, melhor_praia_nome: String(r.melhor_praia_nome).slice(0, 80),
      cidade_mais_divertida: r.cidade_mais_divertida, ajuda: r.ajuda, nps: r.nps, estrelas: r.estrelas };
    const { data, error } = await c.from('pesquisa_temporada').upsert(linha, { onConflict: 'user_id,temporada' }).select('*');
    if (error || !data?.length) return { erro: semTabela(error) ? 'Esta función todavía no está disponible.' : 'No pudimos guardar. Probá de nuevo.' };
    metricas.pesquisa = data[0];
    return { ok: true };
  } catch { return { erro: 'Sin conexión. Revisá tu internet y probá de nuevo.' }; }
}

// Convites (aparecem no Início, nunca bloqueiam): "Ahora no" esconde por um tempo, guardado no aparelho.
const CHAVE_ADIA = 'sce-metricas-adiado';
function adiados() { try { return JSON.parse(localStorage.getItem(CHAVE_ADIA) || '{}') || {}; } catch { return {}; } }
export function adiar(tipo, dias) { const a = adiados(); a[tipo] = Date.now() + dias * 864e5; try { localStorage.setItem(CHAVE_ADIA, JSON.stringify(a)); } catch { /* modo privado */ } }
const adiado = (tipo) => (adiados()[tipo] || 0) > Date.now();

/** Convite do Início: 'pesquisa' (último dia/fim do passe, sem resposta) > 'perfil' (nunca respondeu) > null. */
export function conviteDoInicio() {
  if (!contaDisponivel() || !conta.usuario || ehAdmin() || !metricas.pronto || metricas.indisponivel || metricas.uid !== conta.usuario.id) return null;
  if (metricas.temporada && !metricas.pesquisa && !adiado('pesquisa')) return 'pesquisa';
  if (!metricas.perfil && !adiado('perfil')) return 'perfil';
  return null;
}
