// Avisos no celular (Web Push) disparados pelo coletor, por REGRAS sobre o estado novo.
// Sem repetição: cada aviso tem uma chave guardada em estado.push_enviados (48 h). Sem push das 22 h às 7 h.
import webpush from 'web-push';

const T = {
  inmet: { es: 'Alerta oficial: {e}', pt: 'Alerta oficial: {e}', en: 'Official alert: {e}' },
  inmetTxt: { es: 'INMET · nivel {n}, hasta las {h}.', pt: 'INMET · nível {n}, até as {h}.', en: 'INMET · {n} level, until {h}.' },
  chuva: { es: 'Lluvia en camino', pt: 'Chuva chegando', en: 'Rain on the way' },
  chuvaTxt: { es: '{p}% de chance de lluvia cerca de las {h}. Buen momento para un plan bajo techo.', pt: '{p}% de chance de chuva perto das {h}. Bom momento para um programa coberto.', en: '{p}% chance of rain around {h}. Good time for an indoor plan.' },
  uv: { es: 'UV extremo hoy', pt: 'UV extremo hoje', en: 'Extreme UV today' },
  uvTxt: { es: 'Índice {n}. Evitá el sol de {a} a {b} y renová el protector.', pt: 'Índice {n}. Evite o sol das {a} às {b} e renove o protetor.', en: 'Index {n}. Avoid the sun from {a} to {b} and reapply sunscreen.' },
  inc: { es: '{t} en {v}', pt: '{t} na {v}', en: '{t} on {v}' },
  incTxt: { es: 'Cerca de {d}. Mirá rutas y tiempos en la app.', pt: 'Perto de {d}. Veja rotas e tempos no app.', en: 'Near {d}. Check routes and travel times in the app.' },
  mar: { es: 'Mar agitado', pt: 'Mar agitado', en: 'Rough sea' },
  marTxt: { es: 'Olas de {o} m en mar abierto. Preferí playas de bahía y bañate cerca del guardavidas.', pt: 'Ondas de {o} m no mar aberto. Prefira praias de baía e entre na água perto do guarda-vidas.', en: '{o} m waves on the open sea. Pick bay beaches and swim near a lifeguard.' },
};
const TIPO_INC = { acidente: { es: 'Accidente', pt: 'Acidente', en: 'Accident' }, fechada: { es: 'Vía cerrada', pt: 'Via fechada', en: 'Road closed' } };
const NIVEL = { amarelo: { es: 'amarillo', pt: 'amarelo', en: 'yellow' }, laranja: { es: 'naranja', pt: 'laranja', en: 'orange' }, vermelho: { es: 'rojo', pt: 'vermelho', en: 'red' } };
const f = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const hl = (iso) => new Date(new Date(iso).getTime() - 3 * 36e5).toISOString().slice(11, 16);

// Lista os avisos que valem AGORA (cada um com chave única). Quem decide se já foi enviado é enviarAvisos().
export function avisosDaRodada(e, agora = new Date()) {
  const out = [];
  const local = new Date(agora.getTime() - 3 * 36e5); const data = local.toISOString().slice(0, 10), h = local.getUTCHours();
  for (const a of e.avisos_inmet || []) {
    if (new Date(a.inicio) > new Date(agora.getTime() + 6 * 36e5)) continue; // só o que começa nas próximas 6 h
    out.push({ chave: `inmet:${a.id}`, tipo: 'chuva', url: '/avisos', tag: 'inmet', titulo: (l) => f(T.inmet[l], { e: a.evento }), texto: (l) => f(T.inmetTxt[l], { n: NIVEL[a.nivel]?.[l] || a.nivel, h: hl(a.fim) }) });
  }
  const prox = (e.clima?.horas || []).filter((x) => new Date(x.t) > agora).slice(0, 2).find((x) => x.prob >= 70 && x.mm >= 1);
  if (prox && !['chuva', 'tormenta'].includes(e.clima?.cond)) {
    out.push({ chave: `chuva:${data}:${Math.floor(h / 6)}`, tipo: 'chuva', url: '/lluvia', tag: 'chuva', titulo: (l) => T.chuva[l], texto: (l) => f(T.chuvaTxt[l], { p: prox.prob, h: hl(prox.t) }) });
  }
  const c = e.clima;
  if (c?.uv_max_hoje >= 11 && h >= 8 && h <= 11 && c.pico_uv) {
    out.push({ chave: `uv:${data}`, tipo: 'uv', url: '/clima', tag: 'uv', titulo: (l) => T.uv[l], texto: (l) => f(T.uvTxt[l], { n: c.uv_max_hoje, a: `${c.pico_uv[0]}h`, b: `${c.pico_uv[1]}h` }) });
  }
  for (const i of e.transito?.incidentes || []) {
    // só o que pesa: acidente com 10+ min de atraso ou fechamento de 500 m+ numa rodovia; uma vez por via e tipo por dia
    if (!(i.tipo === 'acidente' || i.tipo === 'fechada') || !i.vias?.length || (i.tipo === 'acidente' && i.atraso_min < 10) || (i.tipo === 'fechada' && i.km < 0.5)) continue;
    const v = i.vias.join('/');
    if (out.some((x) => x.chave === `inc:${data}:${i.tipo}:${v}`)) continue;
    out.push({ chave: `inc:${data}:${i.tipo}:${v}`, tipo: 'transito', url: '/transito', tag: `inc-${v}`, titulo: (l) => f(T.inc[l], { t: TIPO_INC[i.tipo][l], v }), texto: (l) => f(T.incTxt[l], { d: (i.de || '').split(' / ')[0] }) });
  }
  const ondas = ['norte', 'leste', 'sul'].map((k) => e.mar?.regioes?.[k]?.onda_m || 0);
  const om = Math.max(0, ...ondas);
  if (om >= 2 && h >= 7 && h <= 16) out.push({ chave: `mar:${data}`, tipo: 'mar', url: '/mar', tag: 'mar', titulo: (l) => T.mar[l], texto: (l) => f(T.marTxt[l], { o: String(om).replace('.', l === 'en' ? '.' : ',') }) });
  return out;
}

// Envia os avisos novos para as inscrições que aceitam o tipo; devolve o mapa de chaves enviadas (para o estado).
export async function enviarAvisos(E, db, estado, anterior, agora = new Date()) {
  const enviados = Object.fromEntries(Object.entries(anterior?.push_enviados || {}).filter(([, t]) => agora - new Date(t) < 48 * 36e5));
  const h = new Date(agora.getTime() - 3 * 36e5).getUTCHours();
  const res = { novos: 0, entregas: 0, removidas: 0 };
  if (!E.VAPID_PUBLIC_KEY || !E.VAPID_PRIVATE_KEY || !db) return { enviados, res: { ...res, pulado: 'sem VAPID ou banco' } };
  if (h >= 22 || h < 7) return { enviados, res: { ...res, pulado: 'madrugada' } };
  const novos = avisosDaRodada(estado, agora).filter((a) => !enviados[a.chave]).slice(0, 3); // no máximo 3 por rodada
  if (!novos.length) return { enviados, res };
  webpush.setVapidDetails((E.VAPID_SUBJECT || '').trim() || 'https://app.scexplorer.online', E.VAPID_PUBLIC_KEY, E.VAPID_PRIVATE_KEY);
  const subs = await db('push_inscricoes?select=id,endpoint,p256dh,auth,idioma,avisos&falhas=lt.5&limit=5000');
  const remover = [];
  for (const a of novos) {
    enviados[a.chave] = agora.toISOString(); res.novos++;
    const alvo = subs.filter((s) => s.avisos?.[a.tipo] !== false);
    for (let i = 0; i < alvo.length; i += 50) {
      await Promise.allSettled(alvo.slice(i, i + 50).map(async (s) => {
        const l = s.idioma || 'es';
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({ titulo: a.titulo(l), texto: a.texto(l), url: a.url, tag: a.tag, idioma: l }), { TTL: 3 * 3600, urgency: a.tipo === 'transito' || a.tipo === 'chuva' ? 'high' : 'normal' });
          res.entregas++;
        } catch (err) { if ([404, 410].includes(err?.statusCode)) remover.push(s.id); }
      }));
    }
  }
  if (remover.length) { await db(`push_inscricoes?id=in.(${[...new Set(remover)].join(',')})`, { method: 'DELETE', prefer: 'return=minimal' }).catch(() => {}); res.removidas = remover.length; }
  return { enviados, res };
}
