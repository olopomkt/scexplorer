// Coletor (Vercel Function): clima, mar, maré, trânsito e avisos.
// Quem chama a cada 12 min é o pg_cron do Supabase (migration 004), com `Authorization: Bearer <CRON_SECRET>`.
// O cron da própria Vercel não serve: no plano Hobby ele roda só 1x por dia.
// Sem o segredo certo responde 401 e não coleta nada (cada rodada gasta cota da TomTom).
import { createHash, timingSafeEqual } from 'node:crypto';
import { coletar } from './_lib/coletor.mjs';
import { resposta } from './_lib/base.mjs';

const hash = (s) => createHash('sha256').update(s).digest();
const igual = (a, b) => timingSafeEqual(hash(a), hash(b));

async function rodar(req) {
  const segredo = (process.env.CRON_SECRET || '').trim();
  if (!segredo) return resposta(503, { erro: 'CRON_SECRET não configurado' });
  const enviado = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!enviado || !igual(enviado, segredo)) return resposta(401, { erro: 'não autorizado' });
  try {
    let resumo = {};
    await coletar(process.env, { log: (r) => { resumo = r; console.log('coleta', JSON.stringify(r)); } });
    return resposta(200, { ok: true, ms: resumo.ms, falhas: Object.keys(resumo.falhas || {}), gravacao: resumo.gravacao });
  } catch (e) {
    console.error('coleta falhou', e);
    return resposta(500, { erro: 'coleta falhou' });
  }
}

export const GET = rodar;
export const POST = rodar;
