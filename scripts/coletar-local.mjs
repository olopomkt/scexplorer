// Roda o coletor neste computador (npm run coletar), com as chaves do .env.
// Grava no Supabase (se as tabelas existirem) e também em public/dev-estado.json, que o app usa
// em modo de desenvolvimento quando o banco ainda não responde. Esse arquivo não vai para o GitHub.
import { writeFile, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coletar } from '../netlify/lib/coletor.mjs';

const destino = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'dev-estado.json');
// O arquivo anterior faz o papel do banco: cobre seção que falhar e segura rotas/câmbio que ainda estão frescos.
const anterior = await readFile(destino, 'utf8').then(JSON.parse).catch(() => null);
const { estado, gravacao } = await coletar(process.env, { log: () => {}, anterior });
await writeFile(destino, JSON.stringify(estado, null, 1));
const c = estado.clima, m = estado.mar;
console.log(`clima: ${c?.temp}° ${c?.cond} · UV máx ${c?.uv_max_hoje} · chuva 6h ${c?.chuva_prob_6h}% · sol ${c?.astro?.nascer}–${c?.astro?.por} · lua ${c?.astro?.lua}`);
console.log(`mar: onda ${m?.onda_m} m · água ${m?.agua_c}° · marés ${m?.mare?.eventos?.length} · regiões iguais: ${m?.regioes_iguais}`);
console.log(`trânsito: ${(estado.transito?.trechos || []).map((t) => `${t.id} ${t.estado}${t.atraso_min ? ` +${t.atraso_min}` : ''}`).join(' · ')}`);
const tr = estado.transito, z = estado.zonas || {}, cb = estado.cambio;
console.log(`incidentes: ${tr?.incidentes?.length ?? '–'} (${(tr?.incidentes || []).slice(0, 5).map((i) => `${i.tipo}${i.atraso_min ? ` +${i.atraso_min}` : ''} ${i.de || ''}`).join(' · ')})${tr?.incidentes_erro ? ' ERRO ' + tr.incidentes_erro : ''}`);
console.log(`rotas (${estado.rotas?.sentido}): ${(estado.rotas?.rotas || []).map((r) => `${r.id} ${r.min}min/${r.usual_min ?? '?'}`).join(' · ')}`);
const co = estado.corredores;
console.log(`corredores (${co?.vias?.length ?? 0}${co?.falharam?.length ? `, falharam ${co.falharam.join(',')}` : ''}): ${(co?.vias || []).map((v) => `${v.id} ${v.estado} ${v.min}/${v.livre_min}min${v.lentos.length ? ` lentos ${v.lentos.length}` : ''}`).join(' · ')}`);
console.log(`zonas: ${Object.entries(z).filter(([k]) => k !== 'lido_em').map(([k, v]) => `${k} ${v.temp}° ${v.vento_kmh}km/h ${v.vento_dir} raj ${v.rajada_kmh} chuva ${v.chuva_prob_3h}%`).join(' · ')}`);
console.log(`ar: ${JSON.stringify(c?.ar)} · câmbio: USD ${cb?.usd} ARS ${cb?.ars} CLP ${cb?.clp} · mar Palhoça ${m?.regioes?.palhoca?.onda_m} m, GCR ${m?.regioes?.gcr?.onda_m} m`);
console.log(`INMET: ${estado.avisos_inmet.map((a) => `${a.evento} (${a.nivel})`).join(' · ') || 'nenhum'}`);
console.log('falhas:', JSON.stringify(estado.falhas), '· banco:', JSON.stringify(gravacao));
