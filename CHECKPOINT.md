# CHECKPOINT — SC Explorer (06/12/2026)

## Onde paramos
- Último commit: `bd0f2c9` (main, no GitHub, **sem deploy**): trânsito em 20 vias (TomTom Routing, `CORREDORES` em `netlify/lib/coletor.mjs`), perfil de viagem na 1ª entrada (`src/motor/perfil.js`, tela `/mi-perfil`), aba Hablar ES/EN→PT (`src/telas/hablar.js`, `src/conteudo/frases.js`), guia Colectivo (`src/telas/colectivo.js`, `src/conteudo/transporte.js`, conferido:false), UX de seleção (`src/estilo/ux.css`).
- Dev: `npm run dev` → http://localhost:5180 e, no celular, http://192.168.2.115:5180.

## ✅ Banco Supabase RESOLVIDO (06/12, ~21h)
- O dono redefiniu a senha do banco (a mesma de antes). O `DATABASE_URL` do `.env` passou para o **pooler** `aws-1-ca-central-1.pooler.supabase.com:5432`, com usuário `postgres.tvlrnaloeszivnnejqei` (a conexão direta só funciona por IPv6 e não responde daqui).
- As migrations 001 e 002 foram aplicadas e a coleta grava no banco (`estado:true`, 14 leituras). A leitura pública responde 200.
- O texto abaixo fica como histórico.

## (histórico) banco Supabase (tarefa do dono 06/12: "acompanhe ele voltando e já pode ajustar")
- O projeto `tvlrnaloeszivnnejqei` (região **ca-central-1**) saiu da pausa às 16:11 de 06/12. A API REST responde 200.
- **Tabelas ainda NÃO existem** (`estado`, `leituras`, `push_inscricoes`, `relatos` → 404 PGRST205).
- **Bloqueio:** a senha do `DATABASE_URL` no `.env` é recusada (28P01), tanto na conexão direta quanto no pooler `aws-1-ca-central-1.pooler.supabase.com:5432` (usuário `postgres.tvlrnaloeszivnnejqei`). É o mesmo bloqueio de 23/11. O conector "claude.ai Supabase" respondeu 404.
- **Para destravar, uma das duas:**
  1. O dono redefine a senha do banco (Supabase → Project Settings → Database → Reset database password) e troca no `.env`: `DATABASE_URL=postgresql://postgres.tvlrnaloeszivnnejqei:SENHA@aws-1-ca-central-1.pooler.supabase.com:5432/postgres` (`@` na senha vira `%40`).
  2. Ou cola no SQL Editor do Supabase o conteúdo de `supabase/migrations/001_inicial.sql` e depois o de `002_push_relatos.sql`.
- **Depois de destravar:**
  - `npm run migrar -- --seco` (ensaio), depois `npm run migrar`;
  - `npm run coletar`: deve mostrar `banco: {"estado":true…}`;
  - abrir o app e conferir que deixou de usar `public/dev-estado.json`.

## Checkout Stripe (07/12): compra gravada, acesso ainda não existe
- O checkout mora na landing (repo `scexplorer-site`, ver o `CHECKPOINT.md` de lá). O webhook grava cada compra paga em **`public.compras`** (migration **`supabase/migrations/003_compras.sql`**).
- **A migration 003 NÃO está aplicada.** Ela foi ensaiada no banco real em BEGIN…ROLLBACK (gravação, duplicata, CHECKs e RLS ok). Para aplicar: dono diz "pode aplicar a 003" → `npm run migrar`.
- **Investigação do gancho de acesso:** o app de hoje não tem conta, login, sessão nem paywall. Todas as telas são abertas, e as funções da Netlify só tratam coleta, push e relatos. Não há onde ligar a compra.
- **O que falta construir** (PLANO §3.2–3.4, ajustes 16, 22 e 23), sem paywall novo nesta rodada:
  1. **Identidade pelo e-mail da compra:** link de acesso assinado, de uso único e validade curta, enviado ao e-mail da compra (Resend). Nunca "cadastro com o mesmo e-mail assume a conta", porque isso permite roubar a conta (HIVE 2026-11-11).
  2. **Sessão por aparelho, no máximo 4 por conta;** a 5ª derruba a mais antiga.
  3. **Regra de acesso:** existe linha em `compras` com `status = 'paga'` e `now()` entre `acesso_de` e `acesso_ate`. Antes da chegada, só a contagem regressiva.
  4. **Paywall** nas telas de dado ao vivo, e e-mail pós-compra com o link de acesso.
  5. **Botão "Ya llegué"**, remarcação e cancelamento (§3.3–3.5): colunas novas em `compras` quando entrarem.

## Pendências do dono
- Revisar o guia de ônibus (Estrela/São José sem tarifa; sem linha confirmada para Solidão, Matadeiro, Galheta, Lagoinha do Norte, Praia de Cima, Ganchos de Fora).
- Revisar o conteúdo marcado como `conferido:false`.
- Cadastrar na Netlify as 3 variáveis `VAPID_*` (passo a passo em `docs/CHAVES.md`).
- Dar o "pode publicar" (commit com `[deploy]`).
- Antes de vender: o Open-Meteo (mar) exige plano pago para uso comercial.
- Modo demo (`src/dados/demo.js`) ainda sem corredores: só aparecem com os dados reais.
