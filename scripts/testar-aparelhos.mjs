// Limite de 2 aparelhos valendo no servidor (auditoria de segurança 🟡-2, 16/12; decisão do dono: "2 é o máximo").
// A regra no banco (2 ok, 3º barrado, trocar o id não burla, remover libera) é provada em scripts/ensaiar-aparelhos.mjs
// (ROLLBACK, com mutantes). Aqui, sem rede: a migration tem a regra e nenhum texto que o usuário lê promete outro número.
// Uso: node --test scripts/testar-aparelhos.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ler = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const m013 = ler('supabase/migrations/013_limite_2_aparelhos_servidor.sql');

test('013: o 3º aparelho é barrado (n >= 2) e admin fica de fora', () => {
  assert.match(m013, /if n >= 2 and not interno\.e_admin\(uid\) then/);
  assert.doesNotMatch(m013, /n >= 4/);
});

test('013: tem_acesso e meus_produtos exigem a sessão com lugar', () => {
  assert.match(m013, /or \(interno\.sessao_tem_lugar\(auth\.uid\(\)\)\n\s+and exists \(select 1 from public\.meu_passe\(\)/);
  assert.match(m013, /if not coalesce\(interno\.sessao_tem_lugar\(uid\), false\) then return '\{\}'::text\[\]; end if;/);
  assert.match(m013, /a\.sessao = nullif\(auth\.jwt\(\) ->> 'session_id', ''\)::uuid/);
});

test('013: o lugar é da sessão (mesma sessão move; outra sessão viva no mesmo id cai)', () => {
  assert.match(m013, /delete from public\.aparelhos a where a\.user_id = uid and a\.sessao = sess and a\.aparelho <> p_aparelho;/);
  assert.match(m013, /delete from auth\.sessions s where s\.id = antiga and s\.user_id = uid;/);
});

test('o app registra o aparelho ANTES de pedir passe e guias', () => {
  const c = ler('src/dados/conta.js');
  assert.match(c, /await registrarAparelho\(\);\n\s+await Promise\.all\(\[carregarPasse\(\), carregarProdutos\(\)\]\);/);
});

test('nenhum texto do app promete 4 celulares (nem "quinto")', () => {
  for (const arq of ['src/conteudo/textos-conta.js', 'src/telas/conta.js', 'src/telas/suporte.js', 'src/telas/perfil.js']) {
    const s = ler(arq);
    assert.doesNotMatch(s, /\b4 (celulares|phones)|(Hasta|Até|Up to) 4 |quinto|fifth/, arq);
  }
  assert.match(ler('src/conteudo/textos-conta.js'), /'Llegaste a 2 celulares': \['Você chegou a 2 celulares', "You've reached 2 phones"\]/);
});
