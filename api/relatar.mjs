// "¿Cómo está ahí?": recebe o relato de quem está na praia (só opções fechadas) e devolve o resumo das últimas 3 h.
// Limites: 1 relato por praia a cada 20 min e no máximo 8 por hora por visitante.
import { PRAIAS } from '../src/conteudo/lugares.js';
// O limite usa o hash do IP + dia (quemIp), sem o navegador: trocar o User-Agent não zera a contagem.
import { resposta, supabase, quemIp, origemOk, resumirRelatos as resumir } from './_lib/base.mjs';

const IDS = new Set(PRAIAS.map((p) => p.id));
const VALORES = { lotacao: ['baixa', 'media', 'alta'], mar: ['calmo', 'mexido', 'agitado'] };

export async function POST(req) {
  if (req.method !== 'POST') return resposta(405, { erro: 'método' });
  if (!origemOk(req)) return resposta(403, { erro: 'origem' });
  const db = supabase();
  if (!db) return resposta(503, { erro: 'banco não configurado' });
  let b;
  try { b = await req.json(); } catch { return resposta(400, { erro: 'json' }); }
  const praia = String(b?.praia || '');
  if (!IDS.has(praia)) return resposta(400, { erro: 'praia' });
  const reg = { praia, quem: quemIp(req) };
  for (const [k, ok] of Object.entries(VALORES)) if (b[k] != null) { if (!ok.includes(b[k])) return resposta(400, { erro: k }); reg[k] = b[k]; }
  if (b.aguaviva != null) reg.aguaviva = !!b.aguaviva;
  if (!reg.lotacao && !reg.mar && reg.aguaviva == null) return resposta(400, { erro: 'vazio' });
  try {
    const hora = new Date(Date.now() - 36e5).toISOString(), vinte = new Date(Date.now() - 20 * 6e4).toISOString();
    const meus = await db(`relatos?select=praia,em&quem=eq.${reg.quem}&em=gte.${hora}`);
    if (meus.length >= 8 || meus.some((r) => r.praia === praia && r.em >= vinte)) return resposta(429, { erro: 'limite' });
    await db('relatos', { method: 'POST', body: reg, prefer: 'return=minimal' });
    const tres = new Date(Date.now() - 3 * 36e5).toISOString();
    const recentes = await db(`relatos?select=praia,lotacao,mar,aguaviva,em&praia=eq.${praia}&em=gte.${tres}`);
    return resposta(200, { ok: true, resumo: resumir(recentes)[praia] || null });
  } catch (e) {
    console.error('relatar', e);
    return resposta(500, { erro: 'falha ao gravar' });
  }
}
