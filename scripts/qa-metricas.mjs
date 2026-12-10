// QA de navegador das telas de métricas SEM tocar no banco: sessão falsa no localStorage + Supabase interceptado
// (passe, perfil e pesquisa respondidos pelo próprio script; os POSTs são capturados, nada é gravado).
// Uso: PLAYWRIGHT_DIR=<pasta com playwright> node scripts/qa-metricas.mjs http://localhost:5191 [pasta-das-capturas]
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:5191';
const SAIDA = process.argv[3] || join(process.env.TEMP || '.', 'qa-metricas');
mkdirSync(SAIDA, { recursive: true });
const req = createRequire(join(process.env.PLAYWRIGHT_DIR || process.cwd(), 'package.json'));
const { chromium } = req('playwright');

const UID = '11111111-2222-3333-4444-555555555555';
const agora = Date.now();
const sessao = (u) => JSON.stringify({ access_token: 'falso.' + Buffer.from(JSON.stringify({ sub: u, exp: Math.floor(agora / 1000) + 3600 })).toString('base64url') + '.x', token_type: 'bearer',
  expires_in: 3600, expires_at: Math.floor(agora / 1000) + 3600, refresh_token: 'r', user: { id: u, aud: 'authenticated', role: 'authenticated', email: 'qa@scexplorer.online', app_metadata: {}, user_metadata: { idioma: 'es' } } });
let ok = 0, falha = 0;
const t = (n, c, i) => { if (c) ok++; else { falha++; console.log('FALHA', n, i ?? ''); } };

async function cenario(nome, passe, fn) {
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'es-AR' });
  const page = await ctx.newPage();
  const posts = [];
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.addInitScript(([s]) => { localStorage.setItem('sce-sessao', s); localStorage.setItem('sce-idioma', '"es"'); localStorage.setItem('sce-tema', '"escuro"'); localStorage.setItem('sce-lembrar', '1'); sessionStorage.setItem('sce-tutorial-visto', '1'); localStorage.setItem('sce-tutorial', '1'); }, [sessao(UID)]);
  await page.route(/supabase\.co\/(rest|auth)\/v1\//, async (r) => {
    const u = r.request().url(), m = r.request().method();
    const json = (b, st = 200) => r.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
    if (/rpc\/registrar_aparelho/.test(u)) return json({ ok: true });
    if (/rpc\/meu_passe/.test(u)) return json([passe]);
    if (/rpc\/meus_produtos/.test(u)) return json([]);
    if (/\/auth\/v1\/user/.test(u)) return json(JSON.parse(sessao(UID)).user);
    if (/perfil_usuario|pesquisa_temporada/.test(u)) {
      if (m === 'GET') return json([]);
      if (m === 'POST') { const b = JSON.parse(r.request().postData() || '{}'); posts.push({ u, b }); return json([b], 201); }
    }
    if (/\/rest\/v1\/estado/.test(u)) return r.continue();
    return r.continue();
  });
  try { await fn(page, posts); } finally { t(`${nome}: sem erro de JS`, erros.length === 0, erros); await nav.close(); }
}

const fimOntem = new Date(agora - 864e5).toISOString();
await cenario('passe vencido', { plano: 'pase-14', chegada: '2026-11-20', acesso_de: new Date(agora - 15 * 864e5).toISOString(), acesso_ate: fimOntem, guias: [], teste: false }, async (page, posts) => {
  await page.goto(`${BASE}/`);
  await page.waitForURL(/\/pase/, { timeout: 20000 });
  await page.waitForSelector('.mt-convite', { timeout: 15000 });
  t('passe vencido mostra o convite da pesquisa', await page.locator('.mt-convite a[href="/encuesta"]').count() === 1);
  await page.screenshot({ path: join(SAIDA, '1-pase-vencido.png') });
  await page.click('.mt-convite a[href="/encuesta"]');
  await page.waitForSelector('[data-mt-pesquisa]');
  t('7 perguntas', await page.locator('.mt-q').count() === 7);
  await page.click('[data-mt-pesquisa] button[type=submit]');
  t('enviar vazio marca as 7 e não grava', await page.locator('.mt-q.com-erro').count() === 7 && posts.length === 0);
  await page.click('[data-q="cidade_mais_ficou"] [data-v="floripa"]');
  await page.click('[data-q="cidade_mais_gostou"] [data-v="gcr"]');
  await page.fill('[data-mt-busca]', 'joaq');
  t('busca de praia sem acento acha Joaquina', /Joaquina/.test(await page.locator('[data-mt-lista]').innerText()));
  await page.click('[data-mt-lista] [data-mt-praia]');
  await page.click('[data-q="cidade_mais_divertida"] [data-v="floripa"]');
  await page.click('[data-q="ajuda"] [data-v="muito"]');
  await page.click('[data-q="nps"] [data-v="9"]');
  await page.click('[data-q="estrelas"] [data-v="4"]');
  t('4 estrelas acesas', await page.locator('.mt-estrelas button.on').count() === 4);
  t('respondidas: nenhum "Elegí una opción" visível e o alerta some', await page.locator('.mt-erro:visible').count() === 0 && await page.locator('[data-mt-pesquisa] .ct-alerta:visible').count() === 0);
  const larg = await page.evaluate(() => document.documentElement.scrollWidth);
  t('nada vaza na largura (390 px)', larg <= 390, larg);
  await page.screenshot({ path: join(SAIDA, '2-encuesta.png'), fullPage: true });
  await page.click('[data-mt-pesquisa] button[type=submit]');
  await page.waitForSelector('.mt-gracias', { timeout: 10000 });
  const p = posts.find((x) => /pesquisa_temporada/.test(x.u));
  t('POST da pesquisa: upsert por usuário+temporada, campos certos', p && /on_conflict=user_id%2Ctemporada|on_conflict=user_id,temporada/.test(p.u) && p.b.temporada === '2026-27' && p.b.nps === 9 && p.b.estrelas === 4 && p.b.melhor_praia_nome === 'Joaquina' && p.b.user_id === UID, p);
  await page.goto(`${BASE}/mis-datos`);
  await page.waitForSelector('[data-mt-perfil]');
  await page.selectOption('#mt-pais', 'AR');
  await page.fill('#mt-idade', '150');
  await page.click('[data-mt-genero="mulher"]');
  await page.click('[data-mt-perfil] button[type=submit]');
  t('idade 150 recusada na tela, sem gravar', await page.locator('[data-campo="mt-idade"].com-erro').count() === 1 && !posts.some((x) => /perfil_usuario/.test(x.u)));
  await page.fill('#mt-idade', '34');
  await page.screenshot({ path: join(SAIDA, '3-mis-datos.png'), fullPage: true });
  await page.click('[data-mt-perfil] button[type=submit]');
  await page.waitForTimeout(600);
  const pf = posts.find((x) => /perfil_usuario/.test(x.u));
  t('POST do perfil: AR, 34, mulher, upsert por user_id', pf && /on_conflict=user_id/.test(pf.u) && pf.b.pais === 'AR' && pf.b.idade === 34 && pf.b.genero === 'mulher', pf);
});

await cenario('último dia do passe', { plano: 'pase-7', chegada: '2026-12-03', acesso_de: new Date(agora - 6 * 864e5).toISOString(), acesso_ate: new Date(agora + 8 * 3600e3).toISOString(), guias: [], teste: false }, async (page) => {
  await page.goto(`${BASE}/`);
  await page.waitForSelector('.mt-convite', { timeout: 25000 });
  t('Início mostra o convite da pesquisa no último dia', await page.locator('.mt-convite a[href="/encuesta"]').count() === 1);
  await page.screenshot({ path: join(SAIDA, '4-inicio-ultimo-dia.png') });
  await page.click('[data-adiar-convite="pesquisa"]');
  await page.waitForTimeout(300);
  t('"Ahora no" troca para o convite do perfil', await page.locator('.mt-convite a[href="/mis-datos"]').count() === 1);
  await page.goto(`${BASE}/perfil`);
  await page.waitForSelector('.pf-g .mt-convite, .pf-g .pv-card');
  t('Perfil tem "Sobre vos"', /Sobre vos/i.test(await page.locator('.pf').innerText()));
});

console.log(`\nqa-metricas: ${ok} ok · ${falha} falha(s) · capturas em ${SAIDA}`);
process.exit(falha ? 1 : 0);
