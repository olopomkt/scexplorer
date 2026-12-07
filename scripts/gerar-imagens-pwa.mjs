// Gera as imagens do app instalável: telas de abertura do iPhone/iPad (public/splash), o selo monocromático das
// notificações (public/icones/badge-96.png) e as capturas do manifest (public/capturas, com o app rodando).
// Uso: node scripts/gerar-imagens-pwa.mjs [--capturas http://localhost:5181]
// Precisa do Playwright com Chromium (PLAYWRIGHT_DIR = pasta onde ele está instalado, se não estiver neste projeto).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(process.env.PLAYWRIGHT_DIR ? join(process.env.PLAYWRIGHT_DIR, 'package.json') : join(raiz, 'package.json'));
const { chromium } = req('playwright');

// Telas de abertura (retrato): [largura CSS, altura CSS, densidade]. Cobre iPhone SE até 16 Pro Max e os iPads atuais.
export const SPLASH = [
  [440, 956, 3], [430, 932, 3], [428, 926, 3], [414, 896, 3], [414, 896, 2], [402, 874, 3], [393, 852, 3], [390, 844, 3],
  [375, 812, 3], [375, 667, 2], [1024, 1366, 2], [834, 1194, 2], [820, 1180, 2], [810, 1080, 2],
];
const icone = readFileSync(join(raiz, 'public/icones/icone.svg'), 'utf8');
const nomeSplash = ([w, h, d]) => `splash-${w * d}x${h * d}.png`;

const htmlSplash = (w) => `<!doctype html><html><head><style>
  html,body{margin:0;height:100%;background:#050D18;overflow:hidden}
  body{display:grid;place-items:center;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif}
  .c{display:grid;justify-items:center;gap:${Math.round(w * 0.045)}px;transform:translateY(-4%)}
  .c svg{width:${Math.round(Math.min(w * 0.3, 190))}px;height:auto;filter:drop-shadow(0 18px 40px rgba(31,224,190,.18))}
  b{font-weight:800;font-size:${Math.round(Math.min(w * 0.075, 40))}px;letter-spacing:-.02em;color:#fff}
  b i{font-style:normal;background:linear-gradient(90deg,#1FE0BE,#46C2FF);-webkit-background-clip:text;background-clip:text;color:transparent}
  small{font:600 ${Math.round(Math.min(w * 0.034, 17))}px 'Inter','Segoe UI',sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#7F93A8}
</style></head><body><div class="c">${icone}<b>SC <i>Explorer</i></b><small>Florianópolis</small></div></body></html>`;

// Selo das notificações (Android pinta de uma cor só): só o desenho da serra e do mar, branco sobre transparente.
const htmlBadge = `<!doctype html><html><head><style>html,body{margin:0;background:transparent}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
  <circle cx="72" cy="22" r="7" fill="#fff"/>
  <path d="M6 62 C18 62 24 36 34 28 C40 24 44 38 50 42 C54 38 58 34 63 35 C71 37 75 56 85 58 C88 59 90 57 91 55" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M14 76 C26 72 38 79 50 76 C62 73 74 72 86 76" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
</svg></body></html>`;

const nav = await chromium.launch();
try {
  mkdirSync(join(raiz, 'public/splash'), { recursive: true });
  for (const s of SPLASH) {
    const [w, h, d] = s;
    const p = await nav.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d });
    await p.setContent(htmlSplash(w));
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: join(raiz, 'public/splash', nomeSplash(s)) });
    await p.close();
  }
  const b = await nav.newPage({ viewport: { width: 96, height: 96 } });
  await b.setContent(htmlBadge);
  await b.screenshot({ path: join(raiz, 'public/icones/badge-96.png'), omitBackground: true });
  await b.close();

  // Capturas para a janela de instalação (Android/Chrome mostram antes de instalar).
  const i = process.argv.indexOf('--capturas');
  if (i > 0) {
    const base = process.argv[i + 1];
    mkdirSync(join(raiz, 'public/capturas'), { recursive: true });
    const telas = [['inicio', '/', 390, 844, 2], ['playas', '/playas', 390, 844, 2], ['transito', '/transito', 390, 844, 2], ['escritorio', '/', 1280, 800, 1]];
    for (const [nome, rota, w, h, d] of telas) {
      const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, locale: 'es-AR', colorScheme: 'dark', serviceWorkers: 'block' });
      await ctx.addInitScript(() => { localStorage.setItem('sce-idioma', '"es"'); localStorage.setItem('sce-instalar-dispensado', String(Date.now())); });
      const p = await ctx.newPage();
      await p.goto(base + rota, { waitUntil: 'networkidle' });
      await p.waitForTimeout(2500);
      await p.screenshot({ path: join(raiz, 'public/capturas', `${nome}.png`) });
      await ctx.close();
    }
  }
} finally { await nav.close(); }

// Trecho pronto para o index.html (media queries de cada aparelho).
const linhas = SPLASH.map(([w, h, d]) => `  <link rel="apple-touch-startup-image" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${d}) and (orientation: portrait)" href="/splash/${nomeSplash([w, h, d])}">`);
writeFileSync(join(raiz, 'node_modules/.splash-links.html'), linhas.join('\n') + '\n');
console.log(`ok · ${SPLASH.length} telas de abertura · badge-96${process.argv.includes('--capturas') ? ' · capturas' : ''}`);
