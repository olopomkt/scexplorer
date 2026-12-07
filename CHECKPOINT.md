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

## Pendências do dono
- Revisar o guia de ônibus (Estrela/São José sem tarifa; sem linha confirmada para Solidão, Matadeiro, Galheta, Lagoinha do Norte, Praia de Cima, Ganchos de Fora).
- Revisar o conteúdo marcado como `conferido:false`.
- Cadastrar na Netlify as 3 variáveis `VAPID_*` (passo a passo em `docs/CHAVES.md`).
- Dar o "pode publicar" (commit com `[deploy]`).
- Antes de vender: o Open-Meteo (mar) exige plano pago para uso comercial.
- Modo demo (`src/dados/demo.js`) ainda sem corredores: só aparecem com os dados reais.
