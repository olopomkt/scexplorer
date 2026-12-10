// Testes sem rede das métricas do app (src/dados/metricas.js): temporada, quando a pesquisa abre, limpeza do perfil,
// pesquisa completa e qual convite aparece no Início. O banco (RLS, CHECKs, planilha) é testado em ensaiar-metricas.mjs.
// Uso: node --test scripts/testar-metricas.mjs
import './_shim-navegador.mjs';
// conta "configurada" (o vite injeta no build): sem isso o app esconde as métricas
globalThis.__SB_URL__ = 'https://exemplo.supabase.co'; globalThis.__SB_PUB__ = 'pub';
import { test } from 'node:test';
import { registerHooks } from 'node:module';
// import.meta.env é do Vite: no Node vira o de produção (só para os módulos de src/ que as telas importam)
registerHooks({ load(url, ctx, next) {
  const r = next(url, ctx);
  if (url.includes('/src/') && r.source && String(r.source).includes('import.meta.env')) return { ...r, source: String(r.source).replaceAll('import.meta.env', '({ DEV: false, PROD: true })') };
  return r;
} });
import assert from 'node:assert/strict';

const M = await import('../src/dados/metricas.js');
const { conta } = await import('../src/dados/conta.js');

test('temporada de verão: dez a mar = mesma temporada; fuso de Brasília', () => {
  assert.equal(M.temporadaDe('2026-12-20T15:00:00Z'), '2026-27');
  assert.equal(M.temporadaDe('2027-03-15T23:59:00-03:00'), '2026-27');
  assert.equal(M.temporadaDe('2027-01-01T02:00:00Z'), '2026-27'); // 31/12 23h em Brasília
  assert.equal(M.temporadaDe('2027-07-01T12:00:00Z'), '2027-28');
  assert.equal(M.temporadaDe('nada'), null);
});

test('pesquisa abre no ÚLTIMO dia do passe e depois do fim (até 60 dias), nunca antes', () => {
  const ate = '2027-01-10T23:59:59-03:00', fim = Date.parse(ate);
  assert.equal(M.pesquisaAberta({ estado: 'ativo', acesso_ate: ate }, fim - 2 * 864e5), null, '2 dias antes: fechada');
  assert.equal(M.pesquisaAberta({ estado: 'ativo', acesso_ate: ate }, fim - 10 * 3600e3), '2026-27', 'último dia: aberta');
  assert.equal(M.pesquisaAberta({ estado: 'vencido', acesso_ate: ate }, fim + 5 * 864e5), '2026-27', 'depois do fim: aberta');
  assert.equal(M.pesquisaAberta({ estado: 'vencido', acesso_ate: ate }, fim + 61 * 864e5), null, '61 dias depois: fechada');
  assert.equal(M.pesquisaAberta({ estado: 'futuro', acesso_ate: ate }, fim - 10 * 3600e3), null, 'passe futuro: fechada');
  assert.equal(M.pesquisaAberta({ estado: 'nenhum' }), null);
  assert.equal(M.pesquisaAberta(null), null);
});

test('perfil: só valores da lista chegam ao banco; idade 0–120 inteira ou vazia', () => {
  assert.deepEqual(M.limparPerfil({ pais: 'AR', idade: '34', genero: 'mulher' }), { pais: 'AR', idade: 34, genero: 'mulher', idadeInvalida: false });
  assert.deepEqual(M.limparPerfil({ pais: 'US', idade: '', genero: 'x' }), { pais: null, idade: null, genero: null, idadeInvalida: false });
  assert.equal(M.limparPerfil({ idade: '121' }).idadeInvalida, true);
  assert.equal(M.limparPerfil({ idade: '-1' }).idadeInvalida, true);
  assert.equal(M.limparPerfil({ idade: '3.5' }).idadeInvalida, true);
  assert.equal(M.limparPerfil({ idade: '0' }).idade, 0);
  assert.equal(M.limparPerfil({ pais: 'OUTRO', genero: 'nao_dizer' }).genero, 'nao_dizer');
  assert.equal(M.PAISES.length, 20);
});

test('pesquisa completa: lista o que falta na ordem da tela', () => {
  const cheia = { cidade_mais_ficou: 'floripa', cidade_mais_gostou: 'gcr', melhor_praia: 'jurere', melhor_praia_nome: 'Jurerê', cidade_mais_divertida: 'saojose', ajuda: 'muito', nps: 0, estrelas: 1 };
  assert.deepEqual(M.faltaNaPesquisa(cheia), [], 'NPS 0 e 1 estrela valem');
  assert.deepEqual(M.faltaNaPesquisa({}), ['cidade_mais_ficou', 'cidade_mais_gostou', 'melhor_praia', 'cidade_mais_divertida', 'ajuda', 'nps', 'estrelas']);
  assert.deepEqual(M.faltaNaPesquisa({ ...cheia, nps: 11, estrelas: 6, cidade_mais_ficou: 'buenos-aires' }), ['cidade_mais_ficou', 'nps', 'estrelas']);
});

test('convite do Início: pesquisa na hora dela > perfil nunca respondido > nada; "Ahora no" adia', () => {
  conta.usuario = { id: 'u1', email: 'a@b.com', app_metadata: {} };
  Object.assign(M.metricas, { uid: 'u1', pronto: true, indisponivel: false, perfil: null, pesquisa: null, temporada: null });
  assert.equal(M.conviteDoInicio(), 'perfil', 'nunca respondeu o perfil');
  M.metricas.temporada = '2026-27';
  assert.equal(M.conviteDoInicio(), 'pesquisa', 'na hora da pesquisa ela vem primeiro');
  M.adiar('pesquisa', 1);
  assert.equal(M.conviteDoInicio(), 'perfil', '"Ahora no" na pesquisa: volta o do perfil');
  M.metricas.perfil = { pais: null, idade: null, genero: null };
  assert.equal(M.conviteDoInicio(), null, 'perfil já salvo (mesmo vazio) e pesquisa adiada: nada');
  M.metricas.pesquisa = { id: 1 }; localStorage.removeItem('sce-metricas-adiado');
  assert.equal(M.conviteDoInicio(), null, 'pesquisa respondida: nada');
  conta.usuario = { id: 'adm', app_metadata: { role: 'admin' } }; M.metricas.uid = 'adm'; M.metricas.perfil = null; M.metricas.pesquisa = null;
  assert.equal(M.conviteDoInicio(), null, 'admin nunca vê convite');
  conta.usuario = { id: 'u2', app_metadata: {} };
  assert.equal(M.conviteDoInicio(), null, 'estado de outra conta não vale para esta');
  Object.assign(M.metricas, { uid: 'u2', indisponivel: true });
  assert.equal(M.conviteDoInicio(), null, 'banco sem a migration: nada');
});

test('telas: /encuesta e /mis-datos desenham as 7 perguntas e as 3 do perfil, sem "undefined"', async () => {
  globalThis.document ||= { getElementById: () => null };
  const T = await import('../src/telas/metricas.js');
  (await import('../src/prefs.js')).prefs.idioma = 'es'; // o Node diz en-US: o texto da tela é o espanhol
  conta.usuario = { id: 'u9', email: 'x@y.com', app_metadata: {} };
  conta.passe = { estado: 'vencido', acesso_ate: new Date(Date.now() - 864e5).toISOString() };
  Object.assign(M.metricas, { uid: 'u9', pronto: true, indisponivel: false, perfil: null, pesquisa: null, temporada: M.pesquisaAberta(conta.passe) });
  const enc = T.encuesta.render();
  assert.equal((enc.match(/class="pv-q mt-q"/g) || []).length, 7);
  assert.equal((enc.match(/data-mt-r="nps"/g) || []).length, 11, 'NPS de 0 a 10');
  assert.equal((enc.match(/data-mt-r="estrelas"/g) || []).length, 5);
  assert.equal((enc.match(/data-mt-praia=/g) || []).length, 8, 'lista inicial de praias (as mais procuradas)');
  assert.ok(!/undefined|\{\w+\}/.test(enc), 'sem undefined nem marcador sobrando');
  const md = T.meusDados.render();
  assert.equal((md.match(/<option /g) || []).length, 21, '20 países + "Prefiero no decir"');
  assert.equal((md.match(/data-mt-genero=/g) || []).length, 4);
  assert.ok(md.includes('Nunca se muestra ni se vende'), 'finalidade em 1 linha');
  assert.ok(T.cartaoPesquisa().includes('/encuesta'), 'cartão do passe vencido leva à pesquisa');
  M.metricas.pesquisa = { id: 1, nps: 9 };
  assert.ok(T.encuesta.render().includes('¡Gracias por contarnos!'));
  assert.equal(T.cartaoPesquisa(), '', 'respondida: o cartão some');
  conta.passe = { estado: 'ativo', acesso_ate: new Date(Date.now() + 5 * 864e5).toISOString() };
  Object.assign(M.metricas, { pesquisa: null, temporada: M.pesquisaAberta(conta.passe) });
  assert.ok(T.encuesta.render().includes('La encuesta se abre el último día de tu pase'), 'passe no meio: ainda fechada');
});
