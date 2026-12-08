import { defineConfig, loadEnv } from 'vite';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { apiLocal } from './scripts/vite-api-local.mjs';

// O navegador lê o estado direto do Supabase com a chave publishable (pública, só leitura pela RLS).
// Os nomes são os mesmos do .env e do painel da Vercel: SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY.
// A chave secreta nunca entra aqui.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const versao = new Date().toISOString().slice(0, 16);
  let saida = 'dist';
  let precache = []; // arquivos do motor do mapa para o sw.js (plugin sce-sw-build)
  return {
    define: {
      __SB_URL__: JSON.stringify((env.SUPABASE_URL || '').trim()),
      __SB_PUB__: JSON.stringify((env.SUPABASE_PUBLISHABLE_KEY || '').trim()),
      __VAPID_PUB__: JSON.stringify((env.VAPID_PUBLIC_KEY || '').trim()), // pública por natureza (avisos no celular)
      __VERSAO__: JSON.stringify(versao),
      // Trava do app (login + passe válido ou papel admin): LIGADA por padrão. Só desliga com VITE_EXIGIR_PASSE=0
      // (uso de desenvolvimento; nunca em produção).
      __EXIGIR_PASSE__: JSON.stringify(String(env.VITE_EXIGIR_PASSE ?? '').trim() !== '0'),
    },
    plugins: [apiLocal(loadEnv(mode, process.cwd(), '')), {
      // O sw.js recebe o id do build: todo deploy muda o arquivo, o navegador acha a versão nova e o app avisa.
      name: 'sce-sw-build',
      apply: 'build',
      // Também recebe a lista do chunk do motor do mapa (JS + CSS + chunks que só ele importa) para o mapa abrir offline.
      configResolved(c) { saida = join(c.root, c.build.outDir); },
      generateBundle(_, bundle) {
        const lista = new Set();
        const pegar = (nome) => {
          const ch = bundle[nome];
          if (!ch || ch.type !== 'chunk' || ch.isEntry || lista.has(`/${nome}`)) return;
          lista.add(`/${nome}`);
          for (const css of ch.viteMetadata?.importedCss || []) lista.add(`/${css}`);
          for (const dep of ch.imports || []) pegar(dep);
        };
        for (const [nome, ch] of Object.entries(bundle)) if (ch.type === 'chunk' && ch.name === 'motor') pegar(nome);
        precache = [...lista];
      },
      closeBundle() { // depois da cópia da pasta public
        const arq = join(saida, 'sw.js');
        if (existsSync(arq)) {
          writeFileSync(arq, readFileSync(arq, 'utf8')
            .replace("'__BUILD__'", "'" + versao.replace(/[^0-9A-Za-z]/g, '') + "'")
            .replace("'__PRECACHE__'", JSON.stringify(precache)));
        }
      },
    }],
    // O motor do mapa (MapLibre, ~300 KB gzip) é grande por natureza e só desce quando uma tela de mapa abre.
    build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 },
    server: { port: 5180 },
    preview: { port: 5181 },
  };
});
