# Auditoria de qualidade · SC Explorer · 07/12/2026

**Escopo:** a auditoria só leu, rodou e mediu. Nenhum código foi alterado.
**Código auditado:** commit `86d40b0`, com `src/` igual ao de `1aa33ef`. O build saiu de um `git archive` limpo, numa pasta à parte, sem o trabalho em andamento do outro squad.
**Como foi medido:**
- `vite build` + `vite preview` (gzip ligado).
- Playwright, Chromium e WebKit, em 390×844 e em paisagem 844×390, nas 22 rotas.
- 200 cliques automáticos em botões.
- Supabase simulado fora do ar: abortado, HTTP 500 e pendurado.
- Offline com o service worker ativo.
- Lighthouse 12.8 mobile em 3 telas.
- Leitura pública do `estado` real com a chave publishable.
- Leitura anônima das tabelas.
- Revisão de `api/*`, das migrations e do `vercel.json`.
- Revisão de textos e i18n.

`[LOGIN/PWA/PUSH]` marca o que se sobrepõe ao trabalho do outro squad.

## Notas do Lighthouse (mobile, build local)

| Tela | Perf. | Acess. | Boas práticas | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` (1ª visita → `/bienvenida`) | **86** | 100 | 100 | 92 | 2,0 s | 4,0 s | 0 ms | 0 |
| `/playa/jurere` | **58** | 100 | 100 | 92 | 2,7 s | 3,8 s | 1.600 ms | 0 |
| `/transito` | **59** | 100 | 100 | 92 | 2,7 s | 3,7 s | 1.460 ms | 0 |

O SEO 92 vem do teste `robots-txt`. No preview, `/robots.txt` cai no fallback de SPA. Na Vercel o rewrite exclui arquivos com extensão, então o resultado será 404. Mesmo assim, o arquivo não existe.

## O que está OK (medido, sem achado)

- **Segredos no bundle:**
  - o `dist/` tem só `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` e `VAPID_PUBLIC_KEY`;
  - `SUPABASE_SECRET_KEY`, `VAPID_PRIVATE_KEY`, `TOMTOM_KEY`, `WEATHERAPI_KEY`, `CRON_SECRET` e `DATABASE_URL` estão ausentes, conferido pelo valor;
  - zero ocorrências de `sb_secret`, `service_role`, `PRIVATE KEY`, `api.tomtom.com` e `weatherapi.com`.
- **RLS:**
  - a leitura anônima de `push_inscricoes`, `relatos`, `coletas` e `leituras_transito` devolve **401 (42501)**;
  - `estado` só tem SELECT público, e a 001 faz `revoke insert, update, delete, truncate`;
  - a 004 tranca o schema `interno` e a função com `revoke ... from public, anon, authenticated` e usa `set search_path = ''`.
- **Coletor:**
  - Bearer comparado com `timingSafeEqual` sobre o hash;
  - responde 503 sem `CRON_SECRET`;
  - cada fetch tem `AbortSignal.timeout` de 8 a 10 s;
  - as mensagens de falha não levam a URL com a chave, só o host e o status.
- **Layout:** overflow horizontal **0** nas 22 rotas, em Chromium e em WebKit (scrollWidth 390). Zero erros de JS (`pageerror`).
- **Estrutura da página:** 0 imagens sem `alt`, 0 IDs duplicados, 1 `h1` por tela e nenhum botão sem nome acessível.
- **Navegação:**
  - links internos `data-link` quebrados: 0;
  - deep link `/playa/jurere` → botão voltar → `/`;
  - `/playa/nao-existe` e `/lugar/nao-existe` mostram "No encontramos…";
  - âncora `/consejos#id` rola até o alvo.
- **Fuso:** `/clima` mostra o mesmo texto com o aparelho em `America/Sao_Paulo` e em `Europe/Madrid`. Tudo passa por `partesSP()` (`src/i18n.js:39-64`).
- **Acessibilidade e mapa:**
  - `prefers-reduced-motion` existe (`src/estilo/app.css:532`);
  - a ordem de tabulação na home é lógica e todos os 14 primeiros alvos têm foco visível;
  - o MapLibre **não** desce nas telas sem mapa;
  - safe-area de topo e base aplicada (`app.css:48,87,97`).
- **Ações:** 200 cliques e **nenhuma ação morta confirmada**.
  - A heurística marcou 56 casos "sem mudança". Reconferi 18 com o texto inteiro e com Web Share simulado.
  - Todos eram chip que já estava ativo ou efeito fora do DOM: zoom do mapa, `navigator.share`, reordenar.
  - A verificar: `/mi-perfil` "Solo" só troca a classe, sem mudar o texto.
- **Textos:**
  - es-AR sem tuteo e sem `usted` (exceção: 1 "Disculpe");
  - pt-BR sem erro de acento ou crase;
  - todo o conteúdo `{es,pt,en}` está completo;
  - `node scripts/conferir-traducoes.mjs` → "440 textos usados · 577 no dicionário · 0 sem tradução". Esse zero é enganoso: o script não vê chaves passadas por variável (ver P1-13).

---

## P0 · quebra ou segurança

### P0-1 · Uma inscrição de push maliciosa trava o coletor inteiro `[PUSH]`
- **Onde:**
  - `api/_lib/push.mjs:70`: `sendNotification` sem a opção `timeout`;
  - `api/_lib/coletor.mjs:495` vs `:501`: o push roda **antes** de gravar o `estado`;
  - `api/inscrever.mjs:43`: aceita qualquer `https://host/`, sem limite;
  - `api/_lib/base.mjs:147`: sem `Origin`, libera.
- **O que acontece:**
  - O `web-push` só aplica timeout se ele for passado (`node_modules/web-push/src/web-push-lib.js:222`). Sem isso, o `https.request` espera para sempre.
  - Qualquer pessoa pode fazer `curl` em `/api/inscrever` sem cabeçalho `Origin` e cadastrar um endpoint que nunca responde. Basta um `avisosDaRodada` disparar para a função bater os 60 s e morrer.
  - Quando ela morre, **o estado não é gravado**: clima, mar e trânsito congelam para todos.
  - Bônus: o servidor passa a fazer POST para hosts arbitrários (SSRF limitado).
- **Correção:**
  - passar `{ timeout: 5000 }` no `sendNotification`;
  - gravar o `estado` antes do push;
  - aceitar só os hosts dos serviços de push (`fcm.googleapis.com`, `*.push.apple.com`, `updates.push.services.mozilla.com`, `*.notify.windows.com`, `web.push.apple.com`);
  - limitar inscrições por `quem()`.

### P0-2 · Trânsito de 6 h atrás aparece como "Situación actual"
- **Onde:**
  - `src/telas/comum.js:11-13`: o selo só olha `estado.atualizado`;
  - `src/telas/transito.js:48,72`: mostra só a hora, `hora(lido)`.
- **O que acontece (medido no banco às 17h11 de Floripa, horário de pico):**
  - `estado.atualizado` tinha 4 min;
  - `corredores.lido_em` tinha **368 min**, nas 44 vias;
  - `cambio` tinha 78 min, com `falhas.cambio = "economia.awesomeapi.com.br 429"`.
  - A tela de Trânsito diz "Situación actual" e só mostra "Datos de TomTom · 10:4x" no rodapé, sem nenhum aviso.
- **Correção:**
  - selo por seção: se `corredores.lido_em` passar de 60 min, mostrar "Actualizado hace X h" no topo da tela;
  - acima de 120 min, cair para os `transito.trechos`, que estavam em dia;
  - `hora()` com a data quando não for hoje.

### P0-3 · Coletor fora do plano em produção (a verificar)
- **Onde:** o banco real e o `CHECKPOINT.md` ("pg_cron com URL VAZIA", Vercel ainda não criada).
- **O que acontece:**
  - Alguém grava o `estado` a cada ~12 min (4 min de idade na leitura), mas não renova os corredores há 6 h, quando o `planoDaRodada` manda a cada 34 min no pico.
  - Provável: a função agendada antiga da Netlify ainda no ar, com código anterior.
  - Quando o pg_cron ligar, **dois coletores** gastam a mesma cota da TomTom.
- **Correção:**
  - conferir `coletas.detalhes` e o painel da Netlify;
  - desligar a função agendada antiga antes de gravar a URL no `interno.config`.

---

## P1 · atrapalha o uso

### Dados e coletor

**P1-1 · O coletor não tem orçamento de tempo.**
- **Onde:** `api/_lib/coletor.mjs:343-353` e `vercel.json` (`maxDuration` 60).
- **O que acontece:** os corredores rodam em série: 22 vias × (até 8 s + 260 ms de pausa + uma nova tentativa no 429). Bastam ~2,7 s por chamada para passar de 60 s. A função morre e perde a rodada inteira, inclusive o clima já lido. Risco tirado do código, sem tempo medido.
- **Correção:** prazo global (`Date.now() - t0 > 40 s` → parar o laço e marcar `falhas.corredores = 'parcial'`), e gravar o estado parcial.

**P1-2 · Dado de demonstração em produção quando o Supabase falha.**
- **Onde:** `src/dados/estado.js:32`.
- **O que acontece:**
  - Com o Supabase abortado ou em 500 e sem cópia guardada, em **0,37 s** a home mostra dados inventados: "Ahora te conviene: Santo Antônio…", com só um selo pequeno de "Datos de ejemplo".
  - Com o Supabase pendurado, fica **8,4 s** em "Cargando…" e depois cai no demo.
- **Correção:** em produção (`import.meta.env.PROD`, sem `?demo`), mostrar o estado "Sin datos en vivo ahora", com tentar de novo e só o conteúdo fixo (guias, Hablar). O decisor e a lotação não devem rodar sobre o demo.

**P1-3 · A cotação do câmbio falha por limite (429) da AwesomeAPI.**
- **Onde:** `api/_lib/coletor.mjs:198`.
- **O que acontece:** `falhas.cambio` com 429. O conversor mostra só a hora da cotação velha (`src/telas/guias.js:58`).
- **Correção:**
  - ler 1×/h com `If-Modified-Since`, ou usar outra fonte grátis como plano B;
  - mostrar a data quando não for de hoje.

**P1-4 · A primeira tela espera o banco.**
- **Onde:** `src/main.js:92`.
- **O que acontece:**
  - Até o `estado` chegar, a tela inteira é "Cargando…", inclusive a foto, o LCP.
  - O GET do estado mediu 757 ms e **77,8 KB**, repetido a cada 6 min (`main.js:165`), o que pesa no roaming.
- **Correção:**
  - desenhar a casca e a foto antes, com esqueleto nos cartões;
  - pedir só os campos da tela (`select=dados->clima,...`) ou gravar um `estado_resumo` leve.

### Offline e PWA `[PWA]`

**P1-5 · O mapa não abre offline.**
- **Onde:** `public/sw.js:9`: o `BASE` não inclui o chunk do motor.
- **O que acontece:**
  - offline, `/mapa`, `/transito` e `/playa/jurere` ficam com **0 canvas**;
  - `motor-*.js` e `motor-*.css` dão `ERR_FAILED`;
  - a foto `praia-movimentada-1200.webp` também falha;
  - a tela cai no pôster sem aviso (`src/mapa.js:48`, que só registra no dev).
- **Correção:**
  - pré-cachear o chunk do motor (manifesto de assets gerado no build);
  - mostrar "Mapa no disponible sin conexión" no pôster.

**P1-6 · Arquivos sem versão ficam presos no cache.**
- **Onde:** `public/sw.js:6,43`.
- **O que acontece:**
  - `/geo/praias.json`, `/img/*` e `/icones/*` são cache-first sem hash: a correção só chega trocando `VERSAO` à mão;
  - os assets antigos com hash nunca saem do `sce-v3` (16 entradas depois de 1 visita, crescendo a cada deploy).
  - Quando `VERSAO` muda, `skipWaiting` + `clients.claim` com a aba aberta: o chunk antigo do mapa vira 404 na Vercel e o mapa some sem erro. **A verificar no deploy.**
- **Correção:**
  - stale-while-revalidate para `geo` e `img`;
  - limpar os `/assets/` que não estão no manifesto atual;
  - no `vite:preloadError`, recarregar a página.

**P1-7 · Sinal fraco pode deixar o app em branco.**
- **Onde:** `public/sw.js:40`.
- **O que acontece:**
  - a navegação é rede-primeiro sem timeout: com sinal fraco, o app fica em branco até o navegador desistir;
  - o `put('/')` guarda qualquer resposta, inclusive 500.
- **Correção:** `Promise.race` com 3 s e guardar só com `r.ok`.

**P1-8 · O selo offline engana.**
- **Onde:** `src/telas/comum.js:12`.
- **O que acontece:**
  - o selo diz "Sin conexión · datos de 14:30", só com a hora: uma cópia de 3 dias parece de hoje;
  - o aviso de dado velho (>40 min) é pulado quando está offline;
  - offline, `/playa/jurere` mostra a lotação estimada **sem selo nenhum** (medido: `seloOffline=false`).
- **Correção:** "datos de ayer 14:30" ou "hace 2 días", e `seloDado` também no detalhe da praia.

### Acessibilidade e toque

**P1-9 · O foco se perde a cada toque.**
- **Onde:** `src/main.js:90` (`app.innerHTML = casca(...)` em todo `render`).
- **O que acontece:** depois de Enter num botão de `/perfil`, o foco vai para o `BODY`. Quem usa leitor de tela ou teclado volta ao topo a cada filtro.
- **Correção:** guardar um seletor do elemento focado (`data-*` + valor), refocar depois do render e trocar só o `#tela`.

**P1-10 · Nenhum `aria-live` no app.**
- **Onde:** todas as rotas.
- **O que acontece:** 0 `aria-live`/`role=status`. Ficam mudos:
  - "Cargando…";
  - a resposta do relato (`src/telas/praias.js:63`);
  - o erro de localização (`src/telas/explorar.js:85`, `src/telas/guias.js:40`);
  - o selo offline.
- **Correção:** `role="status"` nesses quatro pontos.

**P1-11 · Muitos alvos de toque menores que 44 px.**

| Elemento | Medida | Onde aparece |
|---|---|---|
| link "Fuente" (`a.fonte`) | 51×17 | 74 ocorrências |
| botão voltar | 38×38 | 15 telas |
| botões de `/hablar` | 38 de altura | |
| chips | 32 a 34 de altura | |

- **Telas mais afetadas:** `/colectivo` (62 de 71 alvos), `/hablar` (45 de 67) e `/sos` e `/dinero` (26 cada).
- **Correção:** `min-height: 44px` nos botões e chips, e padding + `::after` maior no `a.fonte`.

**P1-12 · Legibilidade ao sol.**
- **Fonte pequena:** textos < 12 px em quantidade, como 62 elementos em `/playas` e 61 em `/clima` ("Hoy" com 9,5 px).
- **Contraste no tema claro:**
  - "Español" selecionado no segmento: **3,52** com 13 px;
  - rótulos de seção: **4,32** com 11 px.
- **Contraste no tema escuro (o padrão depois da boas-vindas):** "Ahora", "Hoy" e "3 activos" com **2,80** em 9,5 a 11 px.
- **Correção:** piso de 12 px, `--texto-suave` mais escuro no claro, branco puro no segmento ativo ou verde mais escuro.

### Textos e idioma

**P1-13 · A aba "Hablar" não tem tradução.**
- **Onde:** `src/main.js:39` e `src/conteudo/textos.js`.
- **O que acontece:** em pt e en, a aba central mostra "Hablar" nas 22 telas (medido).
- **Correção:** `'Hablar': ['Falar', 'Speak']`. Fazer o `scripts/conferir-traducoes.mjs` ler ABAS, MENU e ROTAS.

**P1-14 · Aviso do mapa em inglês.**
- **Onde:** `src/mapa/motor.js:246` (o `locale` só tem a chave de créditos).
- **O que acontece:** em es aparece "Use two fingers to move the map", que é o texto padrão do MapLibre.
- **Correção:** adicionar `CooperativeGesturesHandler.MobileHelpText` e `WindowsHelpText` com `t()`.

**P1-15 · Cinco nomes de via sem tradução.**
- **Onde:** `api/_lib/coletor.mjs:16,35,40,43,44` ('Puentes', 'Vía Expresa (BR-282)', 'Acceso a…') e `src/mapa/motor.js:224` (o popup não passa por `tn()`).
- **O que acontece:** pt e en veem esses nomes em espanhol.
- **Correção:** entradas em `textos.js` + `esc(tn(tr.via))`.

**P1-16 · Tradução errada na tela de guias.**
- **Onde:** `src/telas/guias.js:93` (`prefs.idioma === 'en' ? f.en : f.es`).
- **O que acontece:** em pt, a tradução aparece em espanhol.
- **Correção:** `f[prefs.idioma]`.

**P1-17 · Frase com tradução errada.**
- **Onde:** `src/conteudo/frases.js:20`.
- **O que acontece:** "Você fala espanhol?" está traduzido como "Do you speak English?".
- **Correção:** "Do you speak Spanish?".

**P1-18 · A voz lê a anotação de gênero.**
- **Onde:** `src/conteudo/guias.js:374` + TTS em `src/telas/guias.js:106`.
- **O que acontece:** a voz lê "homem" e "mulher" em voz alta, porque o filtro de `hablar.js:22` não é aplicado nessa tela.
- **Correção:** usar o mesmo filtro.

**P1-19 · Três termos para ônibus no espanhol.**
- **Onde:** "colectivo" (~35), "ómnibus" (13, `src/conteudo/transporte.js`) e "buses" (`textos.js:304`).
- **Correção:** padronizar em "colectivo".

**P1-20 · Push no idioma errado.** `[PUSH]`
- **Onde:** `api/_lib/push.mjs:6,26` e `src/main.js:123`.
- **O que acontece:**
  - o push do INMET leva o nome do evento em português para quem usa es ou en;
  - o botão de idioma do Início (`cicloIdioma`) não chama `sincronizarPush()`, então o push segue no idioma antigo.
- **Correção:** reaproveitar `EVENTOS_INMET` (`src/motor/avisos.js:8-12`) e chamar `sincronizarPush()` na linha 123.

### Navegação e desempenho

**P1-21 · Voltar perde a rolagem.**
- **Onde:** `src/main.js:95,153`.
- **O que acontece:** em `/playas`, rolado até 900 px, abrir uma praia e voltar deixa a página em **106 px**.
- **Correção:** guardar o `scrollY` por `history.state` e restaurar no `popstate`.

**P1-22 · As telas com mapa travam o celular.**
- **Onde:** `src/mapa.js` / `src/mapa/motor.js`.
- **O que acontece:**
  - TBT de **1.600 ms** (praia) e **1.460 ms** (trânsito);
  - o `motor-*.js` (1,08 MB, 303 KB gzip) gasta **2,7 s** de CPU no mobile.
- **Correção:**
  - montar o mapa só quando o pôster entrar na tela (`IntersectionObserver`) e em `requestIdleCallback`;
  - no detalhe da praia, carregar o mapa com um toque no pôster.

**P1-23 · Fontes e fotos atrasam a pintura.**
- **Fontes:**
  - **Onde:** `index.html:15-17` (Google Fonts).
  - **O que acontece:** o CSS das fontes bloqueia a renderização: economia estimada de 450 a 1.120 ms.
  - **Correção:** hospedar Inter e Plus Jakarta em `woff2` local com `font-display: swap` e `preload`. Isso também tira o IP do visitante do Google (LGPD).
- **Fotos:**
  - **Onde:**
    - `src/ui.js:15` (`img()` sempre com `loading="lazy"`);
    - `src/telas/perfil.js:109`: a foto da boas-vindas é o LCP e está *lazy* (falha `lcp-lazy-loaded`, LCP 4,0 s);
    - `src/telas/inicio.js:39,78` e `src/telas/praias.js:127`: sempre a versão de 1200 px, sem `srcset` (economia de 122 a 170 KiB).
  - **Correção:** `img(..., {lcp:true})` sem lazy e com `fetchpriority="high"`, e `srcset` 480/1200 com `sizes="100vw"`.

### Segurança

**P1-24 · Sem CSP e sem `frame-ancestors`.**
- **Onde:** `vercel.json:15-22`.
- **O que acontece:** o app usa `innerHTML` em todo lugar. Hoje o escape (`esc`) está bem aplicado (97 usos), mas a CSP seria a segunda barreira. HSTS não está declarado (a Vercel costuma pôr sozinha; **a verificar com `curl -sI`** após o deploy).
- **Correção:** `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://*.supabase.co https://tiles.openfreemap.org; worker-src 'self' blob:; frame-ancestors 'none'`, mais `Strict-Transport-Security: max-age=63072000; includeSubDomains`. Ajustar o `script-src` para o script de tema inline do `index.html:18` (hash, ou movê-lo para um arquivo).

**P1-25 · O filtro de origem e o limite de relatos se contornam fácil.**
- **Onde:** `api/_lib/base.mjs:145-149` e `api/relatar.mjs:86-89`.
- **O que acontece:**
  - `origemOk` aceita **qualquer** `*.vercel.app` e pedido sem `Origin`;
  - o limite de relatos usa o hash de IP + User-Agent: trocar o UA zera o limite;
  - a checagem e a inserção não são atômicas (corrida).
- **Correção:**
  - aceitar só o domínio do app e o preview do próprio projeto (`VERCEL_URL`);
  - limitar por IP sem o UA (hash do IP + dia);
  - índice único `(quem, praia, janela de 20 min)` ou RPC com `insert … where not exists`.

---

## P2 · polimento

**Backend**

1. **Coleta sem trava contra rodada dupla.** `api/_lib/coletor.mjs:479-514`: duas rodadas simultâneas (cron + `npm run agendar -- --testar`) leem o mesmo `anterior`, gastam a TomTom duas vezes e podem **mandar o mesmo push duas vezes**, porque o `push_enviados` vem do anterior. Correção: trava com `update estado set coletando_ate = now()+90s where coletando_ate < now() returning`, ou `pg_try_advisory_lock` numa RPC.
2. **Estado público mostra detalhes internos.** `api/_lib/coletor.mjs:473,486`: o `estado` público expõe `falhas`, com até 160 caracteres da resposta de erro do Supabase, e `push_enviados`. Correção: mover para a tabela `coletas` (já é privada).
3. **Contador de falhas de push nunca sobe.** `api/_lib/push.mjs:61,73`: o filtro `falhas=lt.5` não serve para nada e `ultimo_envio` nunca é gravado. Um endpoint que sempre dá 500 recebe para sempre. Correção: `falhas = falhas + 1` nos erros que não são 404/410. `[PUSH]`
4. **Histórico de trânsito sem faxina.** `leituras_transito` cresce sem limite: a faxina de `coletor.mjs:508-509` só cobre `coletas` e `relatos`. Correção: apagar depois de 90 dias.
5. **Hash do visitante dá para reverter.** `api/_lib/base.mjs:125`: o "sal" do hash é o `SUPABASE_URL`, que é público no bundle. Com IPv4 + UA comum, o hash pode ser revertido por força bruta. Correção: sal secreto (`QUEM_SALT`) no env. LGPD.
6. **Notificação marcada sempre como espanhol.** `public/sw.js:54`: `lang: 'es'` fixo. Correção: mandar o idioma no payload. `[PUSH]`

**Navegação e telas**

7. **Rota inexistente vira Início.** `src/main.js:57`: `/qualquer-coisa` mostra o Início com título "Inicio" e a URL errada continua. Correção: `history.replaceState` para `/` ou uma tela "Página no encontrada".
8. **Voltar depois da boas-vindas sai do app.** 1ª visita: depois de "Continuar", o voltar do Android **sai do app** (`about:blank`), porque `/bienvenida` e `/mi-perfil?paso=1` usam `replaceState` (`src/main.js:83,126`). Correção: aceitável. Se quiser, `pushState` no passo 1.
9. **Busca perde o foco ao apagar.** `src/telas/explorar.js:72`: depois de apagar o texto todo, o foco não volta (`ctx.ui.busca` vazio) e o teclado fecha. Correção: refocar sempre que o render veio do input.
10. **Relato preso depois de erro.** `src/telas/praias.js:62-65`:
    - num erro HTTP (404/500), o "Enviar" fica desabilitado: só o `catch` reabilita;
    - os botões de escolha não têm `aria-pressed`;
    - o re-render de 6 em 6 min (`main.js:165`) apaga a escolha pela metade.
    - Correção: reabilitar no `!r.ok`, usar `aria-pressed` e pular o refresh automático com o relato em edição.
11. **Botão de localização morto sem GPS.** `src/telas/explorar.js:82` e `src/telas/guias.js:37`: sem `navigator.geolocation`, o botão não faz nada. Correção: mostrar a mesma mensagem do erro.
12. **Paisagem apertada.** As abas fixas ocupam 72 de 390 px (sobram 318 px de área útil) e falta `safe-area-inset-left/right` com notch de lado. Correção: esconder as abas na paisagem com `max-height: 450px` ou deixá-las mais baixas.

**Desempenho**

13. **Bundle principal pesado.** `index-*.js` tem **406 KB (136 KB gzip)**, com todo `src/conteudo` (305 KB de fonte) junto. Correção: `import()` por tela para `comer`, `passeios`, `transporte`, `guias` e `frases`.
14. **SEO sem `robots.txt`.** Não há `robots.txt` nem `sitemap`. Correção: `public/robots.txt` com `Allow: /`.

**Textos**

15. **Termos e grafias soltos:**
    - "Disculpe" → "Disculpá" (`src/conteudo/guias.js:375`);
    - "chance de lluvia" → "probabilidad" (`api/_lib/push.mjs:9`);
    - "Gob./Gov./Governador Celso Ramos" misturados;
    - duas escalas de lotação ("Baja/Media/Alta" × "Vacía/Normal/Llena");
    - "Centro" fixo em `src/telas/transito.js:29`;
    - "Sale de TICEN" → "Sale del" (`src/motor/onibus.js:10`).
16. **Horários e unidades em en:**
    - o push em en sai "18:30" e o app "6:30 pm" (`api/_lib/push.mjs:20`);
    - `src/motor/perfil.js:28` ignora o relógio de teste `?agora=`;
    - temperatura só com "°".

**Build local**

17. **`dev-estado.json` no build local.** `public/dev-estado.json` (66 KB) vai para o `dist/` do build local. Na Vercel não vai, porque o arquivo está no `.gitignore`. Correção: mover para fora do `public/` (servir pelo middleware do dev).

---

## Sobreposição com o outro squad (resumo)

- `[PUSH]` P0-1, P1-20, P2-3 e P2-6.
- `[PWA]` P1-5, P1-6, P1-7 e P1-8 (o selo offline é do app, mas o diagnóstico é do PWA).
- `[LOGIN]` nada desta lista. A migration 005 e o `api/_lib/email.mjs` apareceram durante a auditoria e ficaram fora do escopo.

## Reproduzir

- O script de medição (Playwright) e o build limpo ficaram em `C:\Users\lopom\AppData\Local\sce-auditoria-0712\`: `medir.py` (fases: rotas, cliques, navegação, supabase, offline, paisagem, fuso, idiomas) e `conferir.py`.
- `python -I medir.py http://localhost:5191 saida.json [fases]` com `vite preview --port 5191` de um build limpo.
