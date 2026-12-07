# CHECKPOINT — SC Explorer (07/12/2026)

## 🚀 Hospedagem: saiu da Netlify, vai para a VERCEL (07/12)
- **Endereço final do app:** `https://app.scexplorer.online`. A landing é outro projeto (`www.scexplorer.online`, repo `scexplorer-site`).
- **Pronto no código:** funções em `api/` (`coletar`, `inscrever`, `relatar`; peças comuns em `api/_lib/`), front chamando `/api/*`, `vercel.json` (preset Vite, `npm run build` → `dist`, rewrite de SPA que deixa `/api` e arquivos de fora, headers de segurança, `maxDuration` 60 s no coletor). `netlify.toml` e `scripts/netlify-ignore.sh` foram removidos.
- **Coletor a cada 12 min = pg_cron do Supabase** (o cron da Vercel Hobby só roda 1x por dia). Migration **004 APLICADA** em 07/12: job `sc-explorer-coletor` (`*/12 * * * *`, ativo) → `interno.disparar_coletor()` → `POST <url>/api/coletar` com `Authorization: Bearer` (segredo no Vault, `coletor_cron_secret` = `CRON_SECRET`). **A URL está VAZIA:** o job roda e não chama nada até alguém gravar a URL.
- **Variáveis:** `.env.vercel` (fora do Git) tem as 9 com valores, para importar no painel: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `TOMTOM_KEY`, `WEATHERAPI_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (= `https://app.scexplorer.online`), `CRON_SECRET`.
- **Próximos passos:**
  1. Dono cria o projeto na Vercel importando `olopomkt/scexplorer` (preset Vite já vem do `vercel.json`) e importa o `.env.vercel` em Environment Variables **antes** do 1º deploy (as chaves do Supabase entram no build).
  2. Com a URL `*.vercel.app` no ar: `npm run agendar -- --url https://<projeto>.vercel.app` e `npm run agendar -- --testar` (espera 200).
  3. Domínio `app.scexplorer.online` na Vercel (CNAME) → `npm run agendar -- --url https://app.scexplorer.online`.
  4. ⚠️ A Vercel publica todo push na main (não há trava de `[deploy]` neste projeto). Se o dono quiser a trava de aprovação, instalar `ignoreCommand` lendo só o TÍTULO do commit (padrão FALK Core).

## Onde paramos
- Último commit: `bd0f2c9` (main, no GitHub, **sem deploy**): trânsito em 20 vias (TomTom Routing, `CORREDORES` em `api/_lib/coletor.mjs`, antes `netlify/lib/`), perfil de viagem na 1ª entrada (`src/motor/perfil.js`, tela `/mi-perfil`), aba Hablar ES/EN→PT (`src/telas/hablar.js`, `src/conteudo/frases.js`), guia Colectivo (`src/telas/colectivo.js`, `src/conteudo/transporte.js`, conferido:false), UX de seleção (`src/estilo/ux.css`).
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
- **Investigação do gancho de acesso:** o app de hoje não tem conta, login, sessão nem paywall. Todas as telas são abertas, e as funções (hoje em `api/`, Vercel) só tratam coleta, push e relatos. Não há onde ligar a compra.
- **O que falta construir** (PLANO §3.2–3.4, ajustes 16, 22 e 23), sem paywall novo nesta rodada:
  1. **Identidade pelo e-mail da compra:** link de acesso assinado, de uso único e validade curta, enviado ao e-mail da compra (Resend). Nunca "cadastro com o mesmo e-mail assume a conta", porque isso permite roubar a conta (HIVE 2026-11-11).
  2. **Sessão por aparelho, no máximo 4 por conta;** a 5ª derruba a mais antiga.
  3. **Regra de acesso:** existe linha em `compras` com `status = 'paga'` e `now()` entre `acesso_de` e `acesso_ate`. Antes da chegada, só a contagem regressiva.
  4. **Paywall** nas telas de dado ao vivo, e e-mail pós-compra com o link de acesso.
  5. **Botão "Ya llegué"**, remarcação e cancelamento (§3.3–3.5): colunas novas em `compras` quando entrarem.

## Pendências do dono
- Revisar o guia de ônibus (Estrela/São José sem tarifa; sem linha confirmada para Solidão, Matadeiro, Galheta, Lagoinha do Norte, Praia de Cima, Ganchos de Fora).
- Revisar o conteúdo marcado como `conferido:false`.
- Criar o projeto na Vercel e importar o `.env.vercel` (ver "Hospedagem" no topo).
- Antes de vender: o Open-Meteo (mar) exige plano pago para uso comercial.
- Modo demo (`src/dados/demo.js`) ainda sem corredores: só aparecem com os dados reais.
