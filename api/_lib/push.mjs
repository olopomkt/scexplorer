// Avisos no celular (Web Push) disparados pelo coletor, por REGRAS sobre o estado novo.
// Sem repetição: cada aviso tem uma chave guardada em estado.push_enviados (48 h). Sem push das 22 h às 7 h.
// Cada envio tem timeout de 5 s (sem ele o web-push espera para sempre e uma inscrição que não responde travava a
// rodada inteira do coletor). Erro que não é 404/410 soma em `falhas`; com 5, a inscrição para de receber.
import webpush from 'web-push';

const T = {
  inmet: { es: 'Alerta oficial: {e}', pt: 'Alerta oficial: {e}', en: 'Official alert: {e}' },
  inmetTxt: { es: 'INMET · nivel {n}, hasta las {h}.', pt: 'INMET · nível {n}, até as {h}.', en: 'INMET · {n} level, until {h}.' },
  chuva: { es: 'Lluvia en camino', pt: 'Chuva chegando', en: 'Rain on the way' },
  chuvaTxt: { es: '{p}% de probabilidad de lluvia cerca de las {h}. Buen momento para un plan bajo techo.', pt: '{p}% de chance de chuva perto das {h}. Bom momento para um programa coberto.', en: '{p}% chance of rain around {h}. Good time for an indoor plan.' },
  uv: { es: 'UV extremo hoy', pt: 'UV extremo hoje', en: 'Extreme UV today' },
  uvTxt: { es: 'Índice {n}. Evitá el sol de {a} a {b} y renová el protector.', pt: 'Índice {n}. Evite o sol das {a} às {b} e renove o protetor.', en: 'Index {n}. Avoid the sun from {a} to {b} and reapply sunscreen.' },
  inc: { es: '{t} en {v}', pt: '{t} na {v}', en: '{t} on {v}' },
  incTxt: { es: 'Cerca de {d}. Mirá rutas y tiempos en la app.', pt: 'Perto de {d}. Veja rotas e tempos no app.', en: 'Near {d}. Check routes and travel times in the app.' },
  mar: { es: 'Mar agitado', pt: 'Mar agitado', en: 'Rough sea' },
  marTxt: { es: 'Olas de {o} m en mar abierto. Preferí playas de bahía y bañate cerca del guardavidas.', pt: 'Ondas de {o} m no mar aberto. Prefira praias de baía e entre na água perto do guarda-vidas.', en: '{o} m waves on the open sea. Pick bay beaches and swim near a lifeguard.' },
};
const TIPO_INC = { acidente: { es: 'Accidente', pt: 'Acidente', en: 'Accident' }, fechada: { es: 'Vía cerrada', pt: 'Via fechada', en: 'Road closed' } };
const NIVEL = { amarelo: { es: 'amarillo', pt: 'amarelo', en: 'yellow' }, laranja: { es: 'naranja', pt: 'laranja', en: 'orange' }, vermelho: { es: 'rojo', pt: 'vermelho', en: 'red' } };
// Nome do evento do INMET (vem em português) nos 3 idiomas. Cópia de src/motor/avisos.js (EVENTOS_INMET): mudou lá, mude aqui.
const EVENTOS_INMET = {
  'Tempestade': ['Tormenta', 'Tempestade', 'Storm'], 'Chuvas Intensas': ['Lluvias intensas', 'Chuvas intensas', 'Heavy rain'],
  'Acumulado de Chuva': ['Lluvia acumulada', 'Acumulado de chuva', 'Heavy rainfall'], 'Vendaval': ['Vendaval', 'Vendaval', 'Gale'],
  'Ventos Costeiros': ['Vientos costeros', 'Ventos costeiros', 'Coastal winds'], 'Onda de Calor': ['Ola de calor', 'Onda de calor', 'Heat wave'],
  'Baixa Umidade': ['Baja humedad', 'Baixa umidade', 'Low humidity'], 'Declínio de Temperatura': ['Descenso de temperatura', 'Declínio de temperatura', 'Temperature drop'],
  'Ressaca': ['Resaca (mar de fondo)', 'Ressaca', 'Storm surge'], 'Granizo': ['Granizo', 'Granizo', 'Hail'],
};
const IDX = { es: 0, pt: 1, en: 2 };
export const eventoInmet = (ev, l) => EVENTOS_INMET[ev]?.[IDX[l] ?? 0] || ev;
const f = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
// hora de Brasília: "18:30" (es/pt) ou "6:30 pm" (en), igual ao app (src/i18n.js hora())
export function horaLocal(iso, l = 'es') {
  const hm = new Date(new Date(iso).getTime() - 3 * 36e5).toISOString().slice(11, 16);
  if (l !== 'en') return hm;
  const h = +hm.slice(0, 2);
  return `${h % 12 || 12}:${hm.slice(3)} ${h < 12 ? 'am' : 'pm'}`;
}
const hEn = (h, l) => (l === 'en' ? `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}` : `${h}h`);

// Lista os avisos que valem AGORA (cada um com chave única). Quem decide se já foi enviado é enviarAvisos().
export function avisosDaRodada(e, agora = new Date()) {
  const out = [];
  const local = new Date(agora.getTime() - 3 * 36e5); const data = local.toISOString().slice(0, 10), h = local.getUTCHours();
  for (const a of e.avisos_inmet || []) {
    if (new Date(a.inicio) > new Date(agora.getTime() + 6 * 36e5)) continue; // só o que começa nas próximas 6 h
    out.push({ chave: `inmet:${a.id}`, tipo: 'chuva', url: '/avisos', tag: 'inmet', titulo: (l) => f(T.inmet[l], { e: eventoInmet(a.evento, l) }), texto: (l) => f(T.inmetTxt[l], { n: NIVEL[a.nivel]?.[l] || a.nivel, h: horaLocal(a.fim, l) }) });
  }
  const prox = (e.clima?.horas || []).filter((x) => new Date(x.t) > agora).slice(0, 2).find((x) => x.prob >= 70 && x.mm >= 1);
  if (prox && !['chuva', 'tormenta'].includes(e.clima?.cond)) {
    out.push({ chave: `chuva:${data}:${Math.floor(h / 6)}`, tipo: 'chuva', url: '/lluvia', tag: 'chuva', titulo: (l) => T.chuva[l], texto: (l) => f(T.chuvaTxt[l], { p: prox.prob, h: horaLocal(prox.t, l) }) });
  }
  const c = e.clima;
  if (c?.uv_max_hoje >= 11 && h >= 8 && h <= 11 && c.pico_uv) {
    out.push({ chave: `uv:${data}`, tipo: 'uv', url: '/clima', tag: 'uv', titulo: (l) => T.uv[l], texto: (l) => f(T.uvTxt[l], { n: c.uv_max_hoje, a: hEn(c.pico_uv[0], l), b: hEn(c.pico_uv[1], l) }) });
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

export const TIMEOUT_PUSH_MS = 5000;

// Envia os avisos novos para as inscrições que aceitam o tipo; devolve o mapa de chaves enviadas (para o estado).
// `enviar` existe para o teste (padrão: web-push).
export async function enviarAvisos(E, db, estado, anterior, agora = new Date(), { enviar = (s, corpo, op) => webpush.sendNotification(s, corpo, op) } = {}) {
  const enviados = Object.fromEntries(Object.entries(anterior?.push_enviados || {}).filter(([, t]) => agora - new Date(t) < 48 * 36e5));
  const h = new Date(agora.getTime() - 3 * 36e5).getUTCHours();
  const res = { novos: 0, entregas: 0, removidas: 0, falhas: 0 };
  if (!E.VAPID_PUBLIC_KEY || !E.VAPID_PRIVATE_KEY || !db) return { enviados, res: { ...res, pulado: 'sem VAPID ou banco' } };
  if (h >= 22 || h < 7) return { enviados, res: { ...res, pulado: 'madrugada' } };
  const novos = avisosDaRodada(estado, agora).filter((a) => !enviados[a.chave]).slice(0, 3); // no máximo 3 por rodada
  if (!novos.length) return { enviados, res };
  webpush.setVapidDetails((E.VAPID_SUBJECT || '').trim() || 'https://app.scexplorer.online', E.VAPID_PUBLIC_KEY, E.VAPID_PRIVATE_KEY);
  const subs = await db('push_inscricoes?select=id,endpoint,p256dh,auth,idioma,avisos,falhas&falhas=lt.5&limit=5000');
  const remover = new Set(), entregues = new Set(), erros = new Map(); // id → falhas atuais
  for (const a of novos) {
    enviados[a.chave] = agora.toISOString(); res.novos++;
    const alvo = subs.filter((s) => s.avisos?.[a.tipo] !== false && !remover.has(s.id));
    for (let i = 0; i < alvo.length; i += 50) {
      await Promise.allSettled(alvo.slice(i, i + 50).map(async (s) => {
        const l = s.idioma || 'es';
        try {
          await enviar({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({ titulo: a.titulo(l), texto: a.texto(l), url: a.url, tag: a.tag, idioma: l }),
            { TTL: 3 * 3600, timeout: TIMEOUT_PUSH_MS, urgency: a.tipo === 'transito' || a.tipo === 'chuva' ? 'high' : 'normal' });
          res.entregas++; entregues.add(s.id);
        } catch (err) {
          if ([404, 410].includes(err?.statusCode)) remover.add(s.id);
          else erros.set(s.id, s.falhas || 0);
        }
      }));
    }
  }
  if (remover.size) { await db(`push_inscricoes?id=in.(${[...remover].join(',')})`, { method: 'DELETE', prefer: 'return=minimal' }).catch(() => {}); res.removidas = remover.size; }
  // entregue → zera o contador e marca o último envio
  const ok = [...entregues].filter((id) => !remover.has(id) && !erros.has(id));
  for (let i = 0; i < ok.length; i += 200) {
    await db(`push_inscricoes?id=in.(${ok.slice(i, i + 200).join(',')})`, { method: 'PATCH', body: { falhas: 0, ultimo_envio: agora.toISOString() }, prefer: 'return=minimal' }).catch(() => {});
  }
  // erro de rede/timeout/5xx → falhas + 1 (uma vez por rodada); com 5 a inscrição sai do filtro falhas=lt.5
  const lista = [...erros].filter(([id]) => !remover.has(id)).slice(0, 200);
  res.falhas = lista.length;
  await Promise.allSettled(lista.map(([id, n]) => db(`push_inscricoes?id=eq.${id}`, { method: 'PATCH', body: { falhas: Math.min(32767, n + 1) }, prefer: 'return=minimal' })));
  return { enviados, res };
}
