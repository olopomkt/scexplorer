# CHECKPOINT — SC Explorer (24/12/2026)

## 29/12/2026 · Avisos que resolvem: 3 a 6 por dia (pedido do dono) — NO AR desde 30/12 16h45 (`34ccb1b`, migration 015 aplicada)
- **Lacuna achada:** o celular só avisava acidente ou rodovia fechada; fila e praia cheia nunca viravam aviso.
- **Motor único** `src/motor/situacoes.js` (app e servidor): fila = tempo agora x o normal DAQUELE horário; desvio só se estiver sem fila; praia sugerida só se não encher nas próximas 2 h; `push_perfil` aprende a hora em que cada via alivia.
- **Ritmo** (`src/dados/avisos-regras.js`): 3 fixos (plano 8h, volta 15h, véspera 19h) + até 3 por acontecimento; teto 6; silêncio 22h-7h igual.
- **Por pessoa:** hospedagem, favoritas, cidades e carro vão na inscrição; o que cada um recebeu fica em `push_inscricoes.enviados`.
- **App:** "Ahora mismo" no início, filas com saída na tela Avisos, 2 interruptores novos (praias, plano).
- **Simular um dia:** `node scripts/simular-avisos.mjs <estado.json> pt`.
- **Conferido em produção:** 1ª entrega às 16h48 de 30/12, sem falha. Conferir sempre em `coletas.detalhes.push`. Falta ver `push_perfil` (hora em que a fila alivia) encher com as leituras dos próximos dias.

## 26/12/2026 · Clima por zona e chuva conferida (pedido do dono: "mostra que está chovendo e está um sol lascado")
- **Causa:** a tela inicial, a animação e os avisos usavam 1 ponto (Centro) e 1 fonte que estima (WeatherAPI).
- **Agora** (`api/_lib/tempo.mjs`): 10 zonas; pluviômetros do Cemaden + METAR do aeroporto + WeatherAPI + OpenWeather. Medidor perto manda; um modelo sozinho não basta para dizer chuva. `certeza`: medida, estimada ou incerta (aparece no cartão).
- **App:** `src/dados/clima-local.js` escolhe a zona (toque em "Por zona" → localização já permitida → hospedagem → Centro). Lotação, decisor e roteiros usam a zona da praia. Aviso de chuva no celular diz onde.
- **Limites:** sem medidor ativo em Gov. Celso Ramos, Tijucas, Porto Belo (Centro) e Canasvieiras. O Cemaden barra rajada de consultas: 1 por rodada, nunca em laço de teste. Epagri/Ciram bloqueia leitura automática.
- Testes: `scripts/testar-tempo.mjs` (inclui o caso real de 26/12).

## 24/12/2026 (2ª entrega) · BR-101 e litoral norte, ônibus e custos
- **Trânsito: 134 vias** (32 no litoral norte: Tijucas 5, Porto Belo 16, Bombinhas 11). BR-101 sem buraco de Biguaçu a Itapema nos 2 sentidos; alternativas por Santa Luzia e Pedro da Téia. Cadeia limitada a 38 km (`CADEIA_MAX_KM`) para caber na cota (~18,6 mil/mês).
- **Ônibus** (`src/conteudo/transporte.js`): revisto com os quadros do Consórcio Fênix. A 212 só faz TISAN → TICEN; a ida é 332/331/221. Linhas de dia útil marcadas. `AVISOS_ONIBUS` tem prazo (`ate`) e some sozinho. Linhas novas: Palhoça 06, Ganchos, circular grátis de GCR, Tijucas, Itapema, Porto Belo e Bombinhas.
- **Dados úteis** por cidade em `src/conteudo/cidades-norte.js` (TPA, pedágio, barco, ônibus, saúde). SOS com UPA de Bombinhas e Porto Belo e hospital de Tijucas, ordenado pela hospedagem quando não há GPS.
- Reconferir: greve pode voltar após 4/1; tarifas de 2027 (29/12 a 2/1); ônibus grátis de Porto Belo em 2027; horários do ônibus de Bombinhas (site da prefeitura bloqueia leitura); Zona Azul de Bombinhas sem fonte oficial.
- 2 contas de presente com passe vitalício, sem admin.

## 24/12/2026 · Alta temporada: lotação, 121 vias, litoral norte e cena animada
- **Lotação** recalibrada (`src/motor/lotacao.js`, `docs/LOTACAO-2026-12.md`): calendário por data, clima da zona, via de acesso de cada praia e relatos. A tela da praia mostra o porquê.
- **Trânsito**: 95 → 121 vias e 9 destinos (Porto Belo e Bombinhas numa chamada só). Routing ~18,9 mil de 20 mil/mês (`scripts/simular-cota.mjs`). **A cota está no limite**: via nova só com outra saindo ou com plano pago.
- **Regiões novas**: `tijucas`, `portobelo`, `bombinhas` (30 praias, 76 lugares e passeios). `LITORAL_NORTE` e `FORA_DA_ILHA` em `lugares.js`; zona de clima ≠ zona de mar (`zonaClima`, `zonaMar`). Listas gerais priorizam a região de quem usa (`noEntorno`).
- **Reforço** de 44 lugares nas 5 cidades antigas; P12 voltou (reabriu no Maps). Tudo auditado no Google Maps em 24/12.
- **Avisos**: o padrão é a Grande Florianópolis; trânsito do litoral norte só para quem escolhe.
- **Cena animada** (`src/telas/cena.js`, `src/estilo/cena.css`): sol, nuvens, chuva, raios, estrelas, ondas pela altura real, nível de calor e fluxo das vias. Para fora da tela e com movimento reduzido.
- **Publicado em 24/12** (3f0d966) com a migration 014 já aplicada (a pesquisa aceita as 3 cidades).
- Pendente: TPA para placa estrangeira sem fonte (confirmar com cobrancatpa@bombinhas.sc.gov.br); balneabilidade do IMA continua sem leitura automática.

## ✅ 16/12: atualização do app (vias, praias, Maps, lugares, Roteiros, Hablar) — PUBLICADA com o ok do dono (`40055a2` + `bf1f121` `[deploy]`, Vercel success; bundle conferido em app.scexplorer.online)
- **Trânsito: 47 → 95 vias**, com GCR por dentro (Av. Nézio João Miranda, Rua Victalino Ávila, Papenborg, Tinguá, orla de Palmas e centro de Ganchos), Continente (Centro de São José, Praia Comprida, Kobrasol, Campinas, Barreiros, Estreito, Capoeiras, Coqueiros e Itaguaçu), Carvoeira, Córrego Grande, Lagoa (SC-404 e centrinho), sul (SC-405, aeroporto, Tapera, Caieira, Açores e Rua da Capela), norte (SC-401 em 3 pedaços + volta, SC-403 ida/volta, Cachoeira, Daniela, Brava e Lagoinha) e Palhoça (Praia do Sonho, orla Pinheira–Papagaio, Enseada de Brito, Praia de Fora, Morro dos Cavalos, Centro e Pedra Branca). Lista em `api/_lib/corredores.mjs`; cada via tem `m`/`mv` (metros da leitura avulsa SEM trânsito, ida/volta).
  - **Leitura ENCADEADA:** 1 chamada da TomTom lê até 6 vias vizinhas (pernas = vias). Se uma via foge de `m`, ela é relida sozinha (retorno na ligação). `solo`/`soloVolta` marcam as que nunca encadeiam ou só não encadeiam à tarde. A metade de cada via é FIXA (`cadeiasDaVez`): nenhuma via passa de 84 min sem leitura no pico.
  - **Cota:** ~18,2 mil Routing/mês de 20 mil (`node scripts/simular-cota.mjs`, que reprova acima de 19 mil ou com via acima de 120 min). Ao mudar vias: `node --env-file=.env scripts/medir-referencia.mjs [--volta] <ids>` e `scripts/calibrar-cadeias.mjs [--volta]`. Ambos gastam chamadas da TomTom.
  - Pontos do Flow (sc401, sc403, lagoa, riotavares, viaexpsul, sc406sul→SC-405, sc410gcr) movidos para cima da via e conferidos na flowSegmentData. Os trechos cobertos por corredor saem da lista (`TRECHO_COBERTO`). `sj-br101gcr` fica só no bloco de comparação de GCR.
- **Praias: 79 → 85**, com a região nova `continente` (Saudade, Praia do Meio, Itaguaçu e Bom Abrigo, com aviso de balneabilidade), mais Cacupé e Jurerê Tradicional.
- **Google Maps:** links pela ficha exata (`query_place_id`) ou pela coordenada (`src/conteudo/gmaps.js`, `linkMapa`). **11 lugares INATIVOS saíram** (fechados de vez: Muve Indoor, Cozinha da Mamma II, Pinball Space; fechados temporariamente: Confraria 187, P12, Casa dos Açores, Engenho Novo, Igreja da Piedade de GCR; não existem mais: Safari Beach Jurerê, Beer and Pork, Porto do Contrato → "Porto a Porto"). Relatório em `docs/MAPS-AUDITORIA-2026-12-16.json`; refazer com `python scripts/auditar-maps.py` antes de cada temporada. O teste `testar-gmaps` reprova lugar novo não auditado.
  - **Dono conferir:** coordenada da Praia do Saquinho (o Maps a põe 3 km ao sul do contorno do OSM; o link ficou pela coordenada do OSM) e se algum temporário reabriu.
- **Lugares novos (9):** Rancho de Canoa, Bar do Vadinho, Basílio Steakhouse, Tropilha Grill, Broddo (Campeche), Sul da Ilha Surf Bar, Catedral, MESC e Jardim Botânico. Todos ativos no Maps e com `conferido:false`.
- **Roteiros:** respeita horário de funcionamento (419 → 0 paradas em lugar fechado), varia de um dia para o outro (99% → 2% de repetição), usa trânsito e vento ao vivo e mostra o porquê de cada parada. Sem hospedagem informada, o dia de carro fica na Ilha (antes, 45% das paradas caíam em GCR/Palhoça). `src/motor/horario.js` lê o texto de horário.
- **Hablar:** lista suspensa de tema (23 temas em 2 grupos) e 7 montadores de pedido com concordância pt/es, 26 combos e 276 frases. Tema e idioma da tradução ficam guardados.
- Testes: `npm test` 110/110, build ok. Revisão independente + QA no navegador (390x844 e 1280x800) com estado real das 95 vias: 0 erro de JS. Os 11 achados foram corrigidos.
- Publicado em 16/12 às 11h41 (sem migration nem variável nova).

## ✅ 10/12: guias premium trilíngues PUBLICADOS (`9ee9a6f` `[deploy]`, Vercel success, bundle novo no ar)
- Bucket `produtos` = 8 arquivos `<id>/<id>.html` (es/pt/en no mesmo arquivo); os 24 antigos (`-es/-pt/-en`) APAGADOS depois de app e n8n apontarem para os novos. Subir de novo: `node --env-file=.env scripts/subir-guias.mjs` (confere byte a byte; `--apagar-antigos` remove o formato velho).
- `/api/produto` lê `<id>/<id>.html` e marca o idioma do app (rádio do seletor + `data-inicial`): o iframe do leitor NÃO roda scripts, então a troca ES · PT · EN dentro do app é só CSS (`:has`; provado em Chromium e WebKit). Botões "Comprar" do guia (`https://www.scexplorer.online/comprar?p=…`) viram `/guias-premium/<id>` da loja. Leitor reajusta a altura ao trocar idioma; "Descargar" baixa `sc-explorer-<id>.html`.
- `sincronizar-produtos.mjs` e `publicar-onda2.mjs` no formato novo (antes, todo guia novo viraria "pendente").
- Testes: `npm test` 69/69 (2 novos: idioma marcado pelo app no arquivo REAL; mutante sem a marcação reprova 2), build ok, app ao vivo 0 erro de JS.
- ⚠️ **Pendente (anterior a esta mudança):** `GET /api/produto` em produção responde **503 "não configurado"**: falta `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` ou `SUPABASE_SECRET_KEY` nas variáveis da Vercel do app (estão no `.env.vercel` local). Sem isso o leitor de guias não abre para quem comprou. Importar no painel da Vercel com o ok do dono.

## ✅ 09/12 noite: métricas + loja em R$ PUBLICADAS (revisão independente antes)
- **Regra do turista (dono):** loja mostra R$ só com IP do Brasil **e** app em pt (`src/dados/moeda.js` pergunta `/api/precos?lang=pt`); es/en = US$ sem perguntar. Purchase do pixel espera a moeda (antes saía USD em compra paga em R$). Avulsos R$ 37/47 e pack R$ 147 PROVISÓRIOS até o dono confirmar.
- **Corrigido na revisão:** `src/dados/metricas.js` não entra mais em laço de pedido+redesenho quando a leitura falha (nova tentativa única após 30 s); `/encuesta` com `aria-labelledby` em cada grupo de opções; migration **010_metricas_hash_vazio.sql APLICADA** (`interno.hash_email(NULL)` devolvia o hash de '' e juntava no mesmo "ID cliente" toda venda que só o n8n viu; conferido: NULL → NULL, 0 linhas com hash de vazio; ensaio `scripts/ensaiar-010.mjs` 8/8).
- Testes: `npm test` 67/67, build ok.

## 📊 Métricas: perfil, pesquisa de fim de viagem e planilha (09/12; publicado na noite de 09/12, ver acima)
- **Migration `009_metricas.sql` APLICADA** em 09/12 (aditiva): `perfil_usuario` (país da lista de 20, idade 0–120, gênero; RLS só o próprio), `pesquisa_temporada` (1 por usuário e temporada; cidades das 5, praia do catálogo, ajuda, NPS 0–10, estrelas 1–5; RLS), `metricas_checkout` (gravada pelo n8n) e `metricas_planilha()` (só service_role, e-mail mascarado). Ensaio: `node --env-file=.env scripts/ensaiar-metricas.mjs` (45 checagens, ROLLBACK).
- **Telas:** `/mis-datos` ("Sobre vos": 3 perguntas opcionais + finalidade + "Borrar mis respuestas"), `/encuesta` (7 perguntas; abre no ÚLTIMO dia do passe e até 60 dias depois; admin = só prévia, não grava). Cartões: Perfil ("Sobre vos"), Início (convite leve, "Ahora no" adia), `/pase` vencido. As duas rotas exigem login mas não passe (SO_CONTA). Código: `src/dados/metricas.js`, `src/telas/metricas.js`, `src/estilo/metricas.css`, textos em `src/conteudo/textos-metricas.js` (es/pt/en).
- **Testes:** `npm test` 67/67 + traduções 0 faltando; build ok; QA de navegador sem tocar no banco (Supabase interceptado): `PLAYWRIGHT_DIR=<pasta> node scripts/qa-metricas.mjs http://localhost:5197` → 15/15.
- **Planilha** "SC Explorer · Métricas" (conta infinitymkt00) e fluxos n8n: repo `scexplorer-site`, `n8n/metricas/` e `n8n/LEIA-ME.md` § Métricas.
- **Falta (dono):** OK para `git push` (publica as telas). Push/e-mail lembrando a pesquisa NÃO foi feito (o coletor manda aviso por inscrição, não por pessoa; precisa de job próprio com marca de "já lembrado").

## 📲 Botão "Instalar aplicación" na 1ª tela pós-login (08/12, commit local SEM push e SEM deploy)
- Conferido antes: produção = `origin/main` = `4a40d51`; manifest idêntico ao do repo, `sw.js` com `__BUILD__`/`__PRECACHE__` trocados, motor e ícones 200. Faltava só `/apple-touch-icon.png` na raiz (404) → copiado do `icone-180`.
- Botão `botaoInstalar()` (`src/telas/instalar.js`) no herói do início (celular), no topo da capa (computador), no topo das boas-vindas (aparelho novo) e no topo do tutorial (abre por cima do início no 1º login). Substitui o convite discreto, que ficava abaixo da dobra.
- Toque: com o `beforeinstallprompt` guardado → `prompt()`; sem ele → folha com o passo a passo (iPhone: Compartir → Agregar a inicio; Android: menu; computador/Firefox/Safari: instrução própria). Some aberto pelo ícone (standalone) ou depois do `appinstalled`/aceite; volta se o Chrome mandar o evento de novo (app removido).
- `src/dados/instalar.js` virou o 1º import do `main.js` (o evento é guardado antes do login). Corrigido de carona: `.pa-folha` sem tokens de cor (passos do iPhone sem fundo) e o `h1` da capa cobrindo o sino e o perfil no computador.
- Validado (preview com `VITE_EXIGIR_PASSE=0`, Playwright): `getAppManifest` 0 erros; `getInstallabilityErrors` = [] em 390x844 e 1280x800 (perfil persistente); SW ativo controlando `/`; botão dentro da tela sem rolar nos 2 tamanhos, no tutorial e nas boas-vindas; prompt() chamado 1x com evento simulado; WebKit iPhone mostra os 3 passos; offline abre `/playas`; 0 erro de JS.

## 🟢 Onda 2 PRONTA NO LOCAL (08/12): falta o OK do dono para publicar
O que entrou: login obrigatório (trava LIGADA por padrão; só `VITE_EXIGIR_PASSE=0` desliga), papel admin
(`app_metadata.role='admin'`: sem passe, sem limite de celulares; no app basta digitar `admin`), tutorial de 7 passos,
loja "Guías premium" (`/guias-premium`, leitor em `/guias-premium/<id>/leer` via `api/produto.mjs` + bucket privado
`produtos`), Instagram `@app.sc.explorer`, suporte `soporte@scexplorer.online`, auditoria (CSP, HSTS, robots, câmbio
com cache de 1 h e plano B, SW com precache do mapa, push só com sessão…), trava `[deploy]` (`scripts/vercel-ignore.sh`).

**Publicar (nesta ordem, só com o OK do dono):**
1. `node --env-file=.env scripts/publicar-onda2.mjs` — ensaia em ROLLBACK, aplica 003 → 005 → 006 → 007, sobe os
   24 HTML dos guias para o bucket `produtos` e cria/garante `admin@scexplorer.online` (já existe em produção: só
   confirma o papel, a senha não é mexida). Antes, para ver sem gravar: `... publicar-onda2.mjs --seco`.
2. Na Vercel do APP: `VITE_META_PIXEL_ID` (o mesmo da landing) e `QUEM_SALT` (texto aleatório). `RESEND_API_KEY` já listada acima.
3. `git commit --allow-empty -m "Publicar Onda 2 do app [deploy]"` e `git push` (sem `[deploy]` no título a Vercel NÃO publica).
4. Conferir: `curl -sI https://app.scexplorer.online/` = 200; abrir `/` sem sessão → cai em `/entrar`;
   `npm run agendar -- --testar` = 200.

**Decisões:** 007 única = `007_compras_extras.sql` (o webhook grava lá; `meus_produtos()` lê os extras por
`meus_extras()` e soma admin, passe antigo e pack). A venda de guias fica fechada até a landing ligar `CHECKOUT_ABERTO=1`:
o app mostra "Muy pronto". Purchase do pixel só na volta do pagamento, com `eventID` = id da sessão do Stripe.
**Para outros squads:** o painel libera guia avulsa gravando em `compras_extras` (`origem`/`canal` = 'admin');
a landing lê `estado` direto (`envivo.js`): fechar o RLS do `estado` só depois de trocar por uma view pública.

## 🚀 Hospedagem: saiu da Netlify, vai para a VERCEL (07/12)
- **Endereço final do app:** `https://app.scexplorer.online`. A landing é outro projeto (`www.scexplorer.online`, repo `scexplorer-site`).
- **Pronto no código:** funções em `api/` (`coletar`, `inscrever`, `relatar`; peças comuns em `api/_lib/`), front chamando `/api/*`, `vercel.json` (preset Vite, `npm run build` → `dist`, rewrite de SPA que deixa `/api` e arquivos de fora, headers de segurança, `maxDuration` 60 s no coletor). `netlify.toml` e `scripts/netlify-ignore.sh` foram removidos.
- **Coletor a cada 12 min = pg_cron do Supabase** (o cron da Vercel Hobby só roda 1x por dia). Migration **004 APLICADA** em 07/12: job `sc-explorer-coletor` (`*/12 * * * *`, ativo) → `interno.disparar_coletor()` → `POST <url>/api/coletar` com `Authorization: Bearer` (segredo no Vault, `coletor_cron_secret` = `CRON_SECRET`). **A URL está VAZIA:** o job roda e não chama nada até alguém gravar a URL.
- **Variáveis:** `.env.vercel` (fora do Git) tem as 9 com valores, para importar no painel: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `TOMTOM_KEY`, `WEATHERAPI_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (= `https://app.scexplorer.online`), `CRON_SECRET`.
- **Próximos passos:**
  1. Dono cria o projeto na Vercel importando `olopomkt/scexplorer` (preset Vite já vem do `vercel.json`) e importa o `.env.vercel` em Environment Variables **antes** do 1º deploy (as chaves do Supabase entram no build).
  2. Com a URL `*.vercel.app` no ar: `npm run agendar -- --url https://<projeto>.vercel.app` e `npm run agendar -- --testar` (espera 200).
  3. Domínio `app.scexplorer.online` na Vercel (CNAME) → `npm run agendar -- --url https://app.scexplorer.online`.
  4. Trava `[deploy]` INSTALADA em 08/12 (`ignoreCommand` → `scripts/vercel-ignore.sh`, lê só o título do commit).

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

## Conta, passe, PWA e suporte (07/12, commits locais, SEM push)
- **A conta nasce na compra:** o webhook da landing cria o usuário (Admin API, já confirmado) com senha provisória de
  7 dias e manda o e-mail de acesso (Resend). No 1º login o app obriga "Creá tu contraseña" (`/crear-clave`); depois
  `api/senha-definida.mjs` tira a marca `trocar_senha`. Cadastro público não existe.
- Telas novas: `/entrar`, `/olvide-clave`, `/nueva-clave`, `/crear-clave`, `/verificar`, `/dispositivos` (limite de 4),
  `/pase`, `/cuenta` (senha, e-mail, celulares, sair de todos, excluir), `/soporte` (FAQ + formulário). Atalhos dos
  e-mails: `/#entrar`, `/#soporte`.
- **Migrations 003 e 005 NÃO aplicadas.** Ensaio: `node --env-file=.env scripts/ensaiar-contas.mjs` (29 checagens, ROLLBACK).
  Sem a 005 o app funciona: passe e celulares aparecem como "todavía no disponible" e nada trava.
- **Trava do passe LIGADA por padrão desde a Onda 2** (só `VITE_EXIGIR_PASSE=0` desliga). Por isso as migrations
  entram ANTES do deploy (`publicar-onda2.mjs`).
- Modelos de e-mail e configuração do painel do Supabase: `supabase/templates/LEIA-ME.md`.
- `npm run dev` / `npm run preview` agora respondem `/api/*` no computador (`scripts/vite-api-local.mjs`).
- Imagens do app instalável (telas de abertura do iPhone, selo das notificações, capturas do manifest):
  `PLAYWRIGHT_DIR=<pasta com playwright> node scripts/gerar-imagens-pwa.mjs --capturas http://localhost:5181`.
- Ainda não feito (PLANO §3.3–3.5): botão "Ya llegué", remarcação e cancelamento pelo app.

## Pendências do dono
- OK para publicar a Onda 2 (migrations 003/005/006/007 + guias + admin) → seção "Onda 2" no topo.
- Resend: verificar o domínio, criar `RESEND_API_KEY` (app e landing) e `SUPORTE_EMAIL_DESTINO` (caixa que recebe).
- Painel do Supabase: Site URL, Redirect URLs, modelos, signup desligado e SMTP do Resend (`supabase/templates/LEIA-ME.md`).
- Termos §5 dizem que o 5º celular derruba o mais antigo sozinho; o app mostra a lista com o mais antigo marcado e a pessoa escolhe. Ajustar o texto dos termos ou o app.
- Revisar o guia de ônibus (Estrela/São José sem tarifa; sem linha confirmada para Solidão, Matadeiro, Galheta, Lagoinha do Norte, Praia de Cima, Ganchos de Fora).
- Revisar o conteúdo marcado como `conferido:false`.
- Criar o projeto na Vercel e importar o `.env.vercel` (ver "Hospedagem" no topo).
- Antes de vender: o Open-Meteo (mar) exige plano pago para uso comercial.
- Modo demo (`src/dados/demo.js`) ainda sem corredores: só aparecem com os dados reais.
