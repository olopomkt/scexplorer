# SC Explorer

Guia de bolso para o turista em Florianópolis: clima, mar e maré, trânsito, lotação estimada das praias,
dicas com fonte e roteiros. PWA (instala no celular), em espanhol (padrão), português e inglês, com tema
escuro e claro. **Sem IA**: tudo é dado real + regras + texto escrito e conferido.

## Como funciona

```
WeatherAPI (clima, previsão, sol, lua, mar, marés) ─┐
TomTom (7 trechos de via) ──────────────────────────┼─► api/coletar.mjs (Vercel Function; o pg_cron do
INMET (avisos oficiais) ────────────────────────────┘          │  Supabase chama a cada 12 min) grava 1 linha "estado" + histórico
                                                                ▼
                                                     Supabase (tabela estado, leitura pública)
                                                                │
                                         app (Vite, sem framework) lê direto com a chave publishable
```

- **Dicas:** `src/conteudo/dicas.js` (42 dicas; só `confirmada` vai ao ar) + `src/motor/dicas.js` (gatilhos).
- **Lotação:** `src/motor/lotacao.js` — estimativa por hora, dia, temporada, tempo e trânsito. Não é medição.
- **Roteiros:** `src/motor/roteiro.js` — regras sobre `src/conteudo/lugares.js` (lugares reais).
- **Avisos:** `src/motor/avisos.js` — INMET + regras sobre os dados do momento.
- **Mapa:** MapLibre GL (WebGL, vetorial) com tiles grátis do OpenFreeMap e estilo próprio nos 2 temas
  (`src/mapa/estilo.js`). `src/mapa.js` é o lado leve que as telas usam; `src/mapa/motor.js` só baixa quando
  uma tela com mapa abre e mantém UMA instância para o app todo. Calor e areia de cada praia vêm do contorno
  real do OpenStreetMap (`node scripts/praias-geo.mjs` → `public/geo/praias.json`); zoom por zona
  (Ilha/Norte/Leste/Sul/Baías), linha do tempo da lotação por hora e "minha localização".
  Traçado dos trechos do modo demo: `node scripts/trechos-demo.mjs` (OSRM/OSM).
- **Textos da interface:** `src/conteudo/textos.js` (chave em espanhol → [português, inglês]).
- **Identidade visual:** `identidade-visual/` — logotipo, cores, fontes, ícones, fotos, telas e o manual (`GUIA.html`).

## Rodar no computador

```
npm install
npm run coletar     # lê as fontes reais agora (usa o .env) e grava no Supabase e em public/dev-estado.json
npm run dev         # http://localhost:5180
```

Na URL: `?idioma=pt|en|es`, `?tema=claro|escuro`, `?demo` (dados de exemplo) e, só em desenvolvimento,
`?agora=2026-12-20T14:00:00-03:00` (relógio de teste).

Conferências: `node scripts/conferir-traducoes.mjs` (nenhum texto sem tradução) · `npm run build`.

## Banco

`npm run migrar` aplica `supabase/migrations/*.sql` (precisa do `DATABASE_URL` no `.env`).
Sem a senha do banco, cole o SQL da migration no SQL Editor do Supabase.

`npm run migrar -- --so <arquivo>.sql` aplica só aquele arquivo.

## Publicar (Vercel, desde 07/12/2026)

- Projeto Vercel importando este repositório; tudo está no `vercel.json` (preset Vite, `npm run build`, saída `dist`,
  rewrite de SPA, headers de segurança, `maxDuration` das funções). Endereço final: `https://app.scexplorer.online`.
- Funções em `api/` (`coletar`, `inscrever`, `relatar`); peças comuns em `api/_lib/` (o `_` impede virar rota).
- Variáveis: as de `.env.example`, menos `DATABASE_URL` e `OPENWEATHER_KEY`. O `.env.vercel` (gerado neste PC,
  fora do Git) tem os valores prontos para importar no painel.
- **Coletor a cada 12 min:** o cron da Vercel no Hobby roda só 1x por dia, então quem chama é o **pg_cron do
  Supabase** (migration `004_coletor_agendado.sql`): `POST <url>/api/coletar` com `Authorization: Bearer <CRON_SECRET>`.
  O segredo fica no Vault do Supabase (`coletor_cron_secret`) e a URL base na tabela `interno.config`.
  - `npm run agendar` mostra o estado; `npm run agendar -- --url https://app.scexplorer.online` troca a URL;
    `npm run agendar -- --url ''` desliga; `npm run agendar -- --segredo` regrava o segredo a partir do `.env`;
    `npm run agendar -- --testar` dispara 1 rodada agora (gasta cota da TomTom).
