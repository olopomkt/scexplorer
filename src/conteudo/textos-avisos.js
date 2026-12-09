// Dicionário dos avisos (08/12/2026): painel do sino, tela Avisos e ajustes dos avisos no celular.
// Chave em espanhol rioplatense (voseo) → [pt-BR, en]. Entra no dicionário geral em textos.js.
// Os textos das NOTIFICAÇÕES (push) moram no servidor: api/_lib/push.mjs.
export const DA = {
  // painel do sino e cartões
  'Sin avisos por ahora': ['Sem avisos por enquanto', 'No alerts right now'],
  'Sin leer': ['Não lido', 'Unread'],
  'Avisos: {n} sin leer': ['Avisos: {n} não lidos', 'Alerts: {n} unread'],
  'Terminó {q}': ['Terminou {q}', 'Ended {q}'],
  'Empieza a las {h}': ['Começa às {h}', 'Starts at {h}'],
  // tela Avisos
  'Próximos': ['Próximos', 'Coming up'],
  'Ayer': ['Ontem', 'Yesterday'],
  'Avisos en el iPhone': ['Avisos no iPhone', 'Alerts on iPhone'],
  'En iPhone, los avisos en el celular llegan solo con la app instalada en la pantalla de inicio (iOS 16.4 o más nuevo). Instalala y activalos desde Perfil.': [
    'No iPhone, os avisos no celular só chegam com o app instalado na Tela de Início (iOS 16.4 ou mais novo). Instale e ative os avisos pelo Perfil.',
    'On iPhone, phone alerts only arrive with the app installed on the Home Screen (iOS 16.4 or newer). Install it and turn alerts on from Profile.'],
  'Cómo instalar': ['Como instalar', 'How to install'],
  'Tipos, ciudades, horario de silencio y notificación de prueba': ['Tipos, cidades, horário de silêncio e notificação de teste', 'Types, cities, quiet hours and test notification'],
  // ajustes dos avisos no celular (Perfil)
  'Lluvia que llega, accidentes en las rutas, UV extremo y mar agitado. Como máximo 4 por día.': [
    'Chuva chegando, acidentes nas rodovias, UV extremo e mar agitado. No máximo 4 por dia.',
    'Incoming rain, road accidents, extreme UV and rough sea. At most 4 a day.'],
  'Tránsito: avisos de estas ciudades': ['Trânsito: avisos destas cidades', 'Traffic: alerts from these cities'],
  'Estás en {c}. ¿Solo los avisos de tránsito de ahí?': ['Você está em {c}. Só os avisos de trânsito daí?', 'You are in {c}. Only traffic alerts from there?'],
  'Horario de silencio': ['Horário de silêncio', 'Quiet hours'],
  'De 22 h a 7 h (hora de Brasil) solo llegan las alertas graves del INMET (naranja y roja). Lo demás espera a las 7 h.': [
    'Das 22h às 7h (horário de Brasília) só chegam os alertas graves do INMET (laranja e vermelho). O resto espera até as 7h.',
    'From 10 pm to 7 am (Brazil time) only severe INMET alerts (orange and red) come through. Everything else waits until 7 am.'],
  'Enviar notificación de prueba': ['Enviar notificação de teste', 'Send test notification'],
  'Activá los avisos en el celular para probar.': ['Ative os avisos no celular para testar.', 'Turn on phone alerts to test.'],
  'Llega solo a este celular, en unos segundos.': ['Chega só neste celular, em alguns segundos.', 'It reaches only this phone, in a few seconds.'],
  'Enviando…': ['Enviando…', 'Sending…'],
  'Listo: te mandamos una notificación de prueba. Si no aparece, revisá los permisos de notificaciones del celular.': [
    'Pronto: mandamos uma notificação de teste. Se não aparecer, confira as permissões de notificação do celular.',
    'Done: we sent you a test notification. If it does not show up, check your phone’s notification permissions.'],
  'Esperá un minuto para mandar otra prueba.': ['Espere um minuto para mandar outro teste.', 'Wait a minute before sending another test.'],
  'Este celular dejó de recibir avisos. Activalos de nuevo.': ['Este celular parou de receber avisos. Ative de novo.', 'This phone stopped receiving alerts. Turn them on again.'],
  'Entrá en tu cuenta para probar.': ['Entre na sua conta para testar.', 'Sign in to your account to test.'],
  'No pudimos enviar ahora. Probá de nuevo más tarde.': ['Não conseguimos enviar agora. Tente de novo mais tarde.', 'We could not send it now. Try again later.'],
  'Como máximo 4 avisos por día (las alertas graves del INMET no cuentan). Si llegan varios juntos, van en una sola notificación.': [
    'No máximo 4 avisos por dia (os alertas graves do INMET não contam). Se chegarem vários juntos, vão numa notificação só.',
    'At most 4 alerts a day (severe INMET alerts do not count). If several arrive together, they come in a single notification.'],
  // pré-tela dos avisos (src/telas/instalar.js)
  'Pocos avisos y solo cuando importa: como máximo 4 por día. De 22h a 7h, solo alertas oficiales graves. Los desactivás cuando quieras.': [
    'Poucos avisos e só quando importa: no máximo 4 por dia. Das 22h às 7h, só alertas oficiais graves. Você desativa quando quiser.',
    'Few alerts, only when it matters: at most 4 a day. From 10 pm to 7 am, only severe official alerts. Turn them off anytime.'],
};
