// Dicionário da interface: chave = texto em espanhol (idioma padrão) · valor = [português, inglês].
// Conferência: node scripts/conferir-traducoes.mjs (lista o que faltar).
import { DC } from './textos-conta.js';
import { DO } from './textos-onda2.js';
import { D3 } from './textos-onda3.js';
import { DA } from './textos-avisos.js';
import { DL } from './textos-lugares.js';
import { DG } from './textos-gcr.js';
import { DCE } from './textos-cena.js';
import { DM } from './textos-metricas.js';
import { DF } from './textos-falas.js';
import { DR } from './textos-roteiros.js';

export const D = {
  ...DF, // aba Hablar 12/2026: temas da lista suspensa, montadores por categoria e combos (textos-falas.js)
  ...DR, // Itinerarios 16/12/2026: o "por qué" de cada parada, trânsito ao vivo, INMET e "Mi día" (textos-roteiros.js)
  ...DM, // métricas 12/2026: "Sobre vos", pesquisa de fim de viagem e convites (textos-metricas.js)
  ...DC, // conta, central de ayuda, instalação e avisos (as chaves abaixo valem mais, se repetirem)
  ...DO, // loja, tutorial, trava do app e avisos de dado velho (Onda 2)
  ...D3, // cidade atual, previsão de 5 dias, telas unificadas e avisos de preço (Onda 3)
  ...DA, // avisos: painel do sino, tela Avisos e ajustes do celular (textos-avisos.js)
  ...DL, // pesquisa de lugares 12/2026: Explorar, alertas dos roteiros e Día de lluvia (textos-lugares.js)
  ...DCE, // cena animada, motivos da lotação e litoral norte (textos-cena.js)
  ...DG, // Gov. Celso Ramos 12/2026: praias secretas, ambiente do lugar e vias alternativas (textos-gcr.js)
  // navegação e telas
  'Inicio': ['Início', 'Home'], 'Bienvenida': ['Boas-vindas', 'Welcome'], 'Panel principal': ['Painel principal', 'Dashboard'],
  'Playas': ['Praias', 'Beaches'], 'Playa': ['Praia', 'Beach'], 'Mapa': ['Mapa', 'Map'], 'Explorar': ['Explorar', 'Explore'],
  'Avisos': ['Avisos', 'Alerts'], 'Perfil': ['Perfil', 'Profile'], 'Tránsito': ['Trânsito', 'Traffic'], 'Clima y mar': ['Clima e mar', 'Weather & sea'],
  'Mapa de ocupación': ['Mapa de lotação', 'Crowd map'], 'Itinerarios': ['Roteiros', 'Itineraries'], 'Día de lluvia': ['Dia de chuva', 'Rainy day'],
  'Consejos': ['Dicas', 'Tips'], 'Consejos y info': ['Dicas e info', 'Tips & info'], 'Info local': ['Info local', 'Local info'], 'Emergencias': ['Emergências', 'Emergencies'],
  'Menú': ['Menu', 'Menu'], 'Secciones': ['Seções', 'Sections'], 'Volver': ['Voltar', 'Back'], 'Cargando…': ['Carregando…', 'Loading…'],
  'Perfil y ajustes': ['Perfil e ajustes', 'Profile & settings'], 'Playas y ocupación': ['Praias e lotação', 'Beaches & crowds'],
  'Tránsito y tramos': ['Trânsito e trechos', 'Traffic & roads'], 'Itinerarios del día': ['Roteiros do dia', 'Day plans'], 'Mar y marea': ['Mar e maré', 'Sea & tides'],

  // início
  '¡Hola, explorador!': ['Olá, explorador!', 'Hi, explorer!'],
  'Planeá, explorá y aprovechá lo mejor de Florianópolis.': ['Planeje, explore e aproveite o melhor de Florianópolis.', 'Plan, explore and enjoy the best of Florianópolis.'],
  '¿Qué querés hacer hoy?': ['O que você quer fazer hoje?', 'What do you want to do today?'],
  '¿Qué querés hacer hoy? (playa, mirador, itinerario, restaurante…)': ['O que você quer fazer hoje? (praia, mirante, roteiro, restaurante…)', 'What do you want to do today? (beach, viewpoint, itinerary, restaurant…)'],
  'Cambiar idioma': ['Mudar idioma', 'Change language'], 'Ahora': ['Agora', 'Now'], 'ahora': ['agora', 'now'],
  'Ocupación de las playas': ['Lotação das praias', 'Beach crowds'],
  'Mirá cuáles están más llenas en este momento (estimación).': ['Veja quais estão mais cheias agora (estimativa).', 'See which ones are busiest right now (estimate).'],
  'Consejo del momento': ['Dica do momento', 'Tip of the moment'], 'Ver más': ['Ver mais', 'See more'], 'Hoy en Floripa': ['Hoje em Floripa', 'Today in Floripa'],
  'Ocupación': ['Lotação', 'Crowds'], 'Norte de la Isla': ['Norte da Ilha', 'North of the Island'], 'Sur de la Isla': ['Sul da Ilha', 'South of the Island'], 'Este y Lagoa': ['Leste e Lagoa', 'East & Lagoa'],
  'Clima: WeatherAPI · Tránsito: TomTom · Avisos: INMET. Ocupación: estimación del SC Explorer.': ['Clima: WeatherAPI · Trânsito: TomTom · Avisos: INMET. Lotação: estimativa do SC Explorer.', 'Weather: WeatherAPI · Traffic: TomTom · Alerts: INMET. Crowds: SC Explorer estimate.'],
  'Explorá Florianópolis': ['Explore Florianópolis', 'Explore Florianópolis'],
  'Playas, tránsito, clima, consejos e itinerarios, actualizados cada 12 minutos.': ['Praias, trânsito, clima, dicas e roteiros, atualizados a cada 12 minutos.', 'Beaches, traffic, weather, tips and itineraries, updated every 12 minutes.'],
  'Gastronomía': ['Gastronomia', 'Food'], 'Paseos': ['Passeios', 'Tours'], 'Clima ahora en Florianópolis': ['Clima agora em Florianópolis', 'Weather now in Florianópolis'],
  'Próximos días': ['Próximos dias', 'Next days'], 'Tránsito en la Isla': ['Trânsito na Ilha', 'Traffic on the Island'], 'Ver en el mapa': ['Ver no mapa', 'View on map'],
  'estimación': ['estimativa', 'estimate'], 'Estimación': ['Estimativa', 'Estimate'], 'Tramos': ['Trechos', 'Roads'],
  'Itinerario del día': ['Roteiro do dia', 'Today’s itinerary'], 'Itinerario de lluvia': ['Roteiro de chuva', 'Rainy-day itinerary'],
  'Día con lluvia: plan bajo techo': ['Dia de chuva: plano coberto', 'Rainy day: indoor plan'], 'Un día completo en la Isla': ['Um dia completo na Ilha', 'A full day on the Island'],
  'Floripa con lluvia: ¿qué hacer?': ['Floripa com chuva: o que fazer?', 'Floripa in the rain: what to do?'],
  'Mercado Público, museos y cafés bajo techo.': ['Mercado Público, museus e cafés cobertos.', 'Mercado Público, museums and indoor cafés.'],
  'Colectivo: cómo pagar': ['Ônibus: como pagar', 'Bus: how to pay'], 'Pagar con Pix desde Mercado Pago': ['Pagar com Pix pelo Mercado Pago', 'Pay with Pix from Mercado Pago'],
  'Emergencias: 193 · 192 · 190': ['Emergências: 193 · 192 · 190', 'Emergencies: 193 · 192 · 190'],
  'Llevalo en tu celular': ['Leve no seu celular', 'Take it on your phone'],
  'Abrí el enlace en el celular y tocá "Agregar a inicio". Funciona como una app, incluso sin señal.': ['Abra o link no celular e toque em "Adicionar à tela de início". Funciona como um app, até sem sinal.', 'Open the link on your phone and tap "Add to Home Screen". It works like an app, even offline.'],
  'Litoral SC': ['Litoral SC', 'SC coast'],

  // selo do dado
  'Datos de ejemplo': ['Dados de exemplo', 'Sample data'], 'Sin conexión · datos de {h}': ['Sem conexão · dados das {h}', 'Offline · data from {h}'],
  'Actualizado {x}': ['Atualizado {x}', 'Updated {x}'], 'hace {n} min': ['há {n} min', '{n} min ago'], 'hace {n} h': ['há {n} h', '{n} h ago'], 'hace {n} días': ['há {n} dias', '{n} days ago'],

  // clima
  'Ahora en Florianópolis': ['Agora em Florianópolis', 'Now in Florianópolis'], 'Sensación': ['Sensação', 'Feels like'], 'Viento': ['Vento', 'Wind'], 'Humedad': ['Umidade', 'Humidity'],
  'máx.': ['máx.', 'high'], 'mín.': ['mín.', 'low'], 'UV máx.': ['UV máx.', 'Max UV'], 'UV {n} · {nivel}': ['UV {n} · {nivel}', 'UV {n} · {nivel}'],
  'Despejado': ['Céu limpo', 'Clear'], 'Parcialmente nublado': ['Parcialmente nublado', 'Partly cloudy'], 'Nublado': ['Nublado', 'Cloudy'], 'Neblina': ['Neblina', 'Mist'],
  'Lluvia débil': ['Chuva fraca', 'Light rain'], 'Lluvia': ['Chuva', 'Rain'], 'Tormenta': ['Tempestade', 'Storm'],
  'Extremo': ['Extremo', 'Extreme'], 'Muy alto': ['Muito alto', 'Very high'], 'Alto': ['Alto', 'High'], 'Moderado': ['Moderado', 'Moderate'], 'Bajo': ['Baixo', 'Low'],
  'Hoy': ['Hoje', 'Today'], 'hoy': ['hoje', 'today'], 'Mañana': ['Amanhã', 'Tomorrow'], 'Mañana|período': ['Manhã', 'Morning'], 'Hora por hora': ['Hora a hora', 'Hour by hour'],
  'Marea de hoy': ['Maré de hoje', 'Today’s tide'], 'Marea de mañana': ['Maré de amanhã', 'Tomorrow’s tide'], 'altura en metros': ['altura em metros', 'height in meters'],
  'Pleamar': ['Maré alta', 'High tide'], 'Bajamar': ['Maré baixa', 'Low tide'], 'Sin tabla de mareas por ahora.': ['Sem tábua de marés por enquanto.', 'No tide table for now.'],
  'Sol': ['Sol', 'Sun'], 'Luna': ['Lua', 'Moon'], 'Agua': ['Água', 'Water'], 'Olas': ['Ondas', 'Waves'], 'Olas por región': ['Ondas por região', 'Waves by region'],
  'Isla': ['Ilha', 'Island'], 'Calmo': ['Calmo', 'Calm'], 'Agitado': ['Agitado', 'Rough'],
  'El pronóstico no distingue las zonas hoy. Las playas de bahía suelen estar más calmas.': ['A previsão não diferencia as regiões hoje. As praias de baía costumam ficar mais calmas.', 'The forecast doesn’t tell the areas apart today. Bay beaches are usually calmer.'],
  'Clima, mar y mareas: WeatherAPI. Las mareas son de previsión: pueden variar unos minutos.': ['Clima, mar e marés: WeatherAPI. As marés são de previsão: podem variar alguns minutos.', 'Weather, sea and tides: WeatherAPI. Tides are forecasts and may vary by a few minutes.'],
  'Nueva': ['Nova', 'New'], 'Creciente': ['Crescente', 'Waxing crescent'], 'Cuarto creciente': ['Quarto crescente', 'First quarter'], 'Gibosa creciente': ['Gibosa crescente', 'Waxing gibbous'],
  'Llena': ['Cheia', 'Full'], 'Gibosa menguante': ['Gibosa minguante', 'Waning gibbous'], 'Cuarto menguante': ['Quarto minguante', 'Last quarter'], 'Menguante': ['Minguante', 'Waning crescent'],

  // praias
  'Lista': ['Lista', 'List'], 'Todas': ['Todas', 'All'], 'Favoritas': ['Favoritas', 'Favorites'], 'Favorita': ['Favorita', 'Favorite'],
  'Baja': ['Baixa', 'Low'], 'Media': ['Média', 'Medium'], 'Alta': ['Alta', 'High'],
  'bahía · agua calma': ['baía · água calma', 'bay · calm water'], 'olas {m} m': ['ondas {m} m', 'waves {m} m'], 'mar abierto': ['mar aberto', 'open sea'],
  'agua apta': ['água própria', 'safe water'], 'agua no apta': ['água imprópria', 'unsafe water'],
  'De noche las playas están vacías. La estimación vuelve a las 7h.': ['À noite as praias ficam vazias. A estimativa volta às 7h.', 'Beaches are empty at night. The estimate comes back at 7 am.'],
  'Ocupación estimada por hora, día, clima y tránsito. No es una medición.': ['Lotação estimada por hora, dia, clima e trânsito. Não é uma medição.', 'Crowds estimated from time, day, weather and traffic. Not a measurement.'],
  'Todavía no tenés playas favoritas. Tocá el corazón en una playa.': ['Você ainda não tem praias favoritas. Toque no coração de uma praia.', 'No favorite beaches yet. Tap the heart on a beach.'],
  'Ninguna playa en esta zona.': ['Nenhuma praia nesta região.', 'No beaches in this area.'], 'No encontramos esta playa.': ['Não encontramos esta praia.', 'We couldn’t find this beach.'],
  'Foto ilustrativa': ['Foto ilustrativa', 'Illustrative photo'], 'Ocupación por hora': ['Lotação por hora', 'Crowds by hour'], 'Fuera de horario': ['Fora do horário', 'Off hours'],
  'Pico estimado a las {h}': ['Pico estimado às {h}', 'Estimated peak at {h}'],
  'Apta para baño': ['Própria para banho', 'Safe for swimming'], 'No apta para baño': ['Imprópria para banho', 'Unsafe for swimming'], 'Calidad del agua': ['Balneabilidade', 'Water quality'],
  'IMA · último informe': ['IMA · último laudo', 'IMA · latest report'], 'Consultá el informe del IMA antes de bañarte.': ['Consulte o laudo do IMA antes do banho.', 'Check IMA’s report before swimming.'],
  'Apta': ['Própria', 'Safe'], 'No apta': ['Imprópria', 'Unsafe'], 'Cómo llegar': ['Como chegar', 'Directions'],
  'Mapa de la Isla de Santa Catarina': ['Mapa da Ilha de Santa Catarina', 'Map of Santa Catarina Island'],

  // trânsito
  'Libre': ['Livre', 'Clear'], 'Lento': ['Lento', 'Slow'], 'lento': ['lento', 'slow'], 'Detenido': ['Parado', 'Stopped'], 'Cerrado': ['Fechado', 'Closed'], 'cerrado': ['fechado', 'closed'],
  'Flujo libre': ['Fluxo livre', 'Flowing freely'], 'Flujo moderado': ['Fluxo moderado', 'Moderate traffic'], 'Flujo lento': ['Fluxo lento', 'Slow traffic'],
  'Más lento en: {v}.': ['Mais lento em: {v}.', 'Slower on: {v}.'], 'Sin demoras en los tramos principales.': ['Sem atrasos nos trechos principais.', 'No delays on the main roads.'],
  'Situación actual': ['Situação atual', 'Current status'], 'Sin datos de tránsito por ahora.': ['Sem dados de trânsito por enquanto.', 'No traffic data for now.'],
  'Datos de TomTom': ['Dados da TomTom', 'Data from TomTom'], 'El color muestra la velocidad comparada con la vía libre.': ['A cor mostra a velocidade comparada com a via livre.', 'Color shows speed compared with free-flowing traffic.'],
  'Centro': ['Centro', 'Downtown'], 'Aeropuerto': ['Aeroporto', 'Airport'], 'Continente': ['Continente', 'Mainland'],
  '+{n} min de {a} a {b}.': ['+{n} min de {a} a {b}.', '+{n} min from {a} to {b}.'], 'Vía cerrada según TomTom.': ['Via fechada segundo a TomTom.', 'Road closed according to TomTom.'],

  // roteiros e chuva
  'Almuerzo': ['Almoço', 'Lunch'], 'Tarde': ['Tarde', 'Afternoon'], 'Atardecer': ['Pôr do sol', 'Sunset'], 'Noche': ['Noite', 'Evening'],
  'Libre: elegí algo cerca.': ['Livre: escolha algo por perto.', 'Free time: pick something nearby.'],
  'Plan con lluvia': ['Plano com chuva', 'Rain plan'], 'Sugerido para hoy': ['Sugerido para hoje', 'Suggested for today'], 'Floripa bajo techo': ['Floripa coberta', 'Indoor Floripa'],
  '{e} de Floripa': ['{e} de Floripa', 'Floripa {e}'], '1 día': ['1 dia', '1 day'], 'Ocupación media': ['Lotação média', 'Average crowds'],
  'Armado por reglas con el pronóstico del día, sin IA. Siempre lugares reales.': ['Montado por regras com a previsão do dia, sem IA. Sempre lugares reais.', 'Built by rules from the day’s forecast, no AI. Always real places.'],
  'Probabilidad de {p}% en las próximas 6 horas.': ['Chance de {p}% nas próximas 6 horas.', '{p}% chance in the next 6 hours.'],
  'Hoy el pronóstico no indica lluvia fuerte. Igual, este es el plan B.': ['Hoje a previsão não indica chuva forte. Mesmo assim, este é o plano B.', 'No heavy rain in today’s forecast. Still, here’s plan B.'],
  'Itinerario bajo techo': ['Roteiro coberto', 'Indoor itinerary'], 'para hoy': ['para hoje', 'for today'],
  'Horarios de apertura: confirmá en el lugar antes de ir.': ['Horário de funcionamento: confirme no local antes de ir.', 'Opening hours: check with the place before you go.'],

  // dicas
  'Fuente': ['Fonte', 'Source'],
  'Bomberos y guardavidas': ['Bombeiros e guarda-vidas', 'Fire department & lifeguards'], 'Ambulancia (SAMU)': ['SAMU (ambulância)', 'Ambulance (SAMU)'],
  'Policía Militar': ['Polícia Militar', 'Police'], 'Defensa Civil': ['Defesa Civil', 'Civil Defense'],
  'Números nacionales de emergencia de Brasil. Llamada gratuita desde cualquier teléfono.': ['Números nacionais de emergência. Ligação gratuita de qualquer telefone.', 'Brazil’s national emergency numbers. Free to call from any phone.'],
  'Consejos escritos y revisados con fuente. Se eligen según el clima, el mar y el tránsito de ahora, sin IA.': ['Dicas escritas e conferidas, com fonte. São escolhidas pelo clima, o mar e o trânsito de agora, sem IA.', 'Tips written and checked, with sources. Picked by current weather, sea and traffic, no AI.'],

  // avisos
  'Peligro potencial': ['Perigo potencial', 'Potential danger'], 'Peligro': ['Perigo', 'Danger'], 'Gran peligro': ['Grande perigo', 'Great danger'],
  'Lluvia desde las {h}': ['Chuva a partir das {h}', 'Rain from {h}'],
  'Probabilidad del {p}%. Mirá el itinerario de lluvia.': ['Chance de {p}%. Veja o roteiro de chuva.', '{p}% chance. Check the rainy-day itinerary.'],
  'UV extremo de {a} a {b}': ['UV extremo das {a} às {b}', 'Extreme UV from {a} to {b}'],
  'Índice {n}. Buscá sombra y renová el protector cada 2 horas.': ['Índice {n}. Procure sombra e reaplique o protetor a cada 2 horas.', 'Index {n}. Seek shade and reapply sunscreen every 2 hours.'],
  'Mar agitado': ['Mar agitado', 'Rough sea'], 'Olas de {m} m. Bañate frente al guardavidas.': ['Ondas de {m} m. Entre no mar perto do guarda-vidas.', '{m} m waves. Swim near the lifeguard.'],
  '1 activo': ['1 ativo', '1 active'], '{n} activos': ['{n} ativos', '{n} active'], 'Todos': ['Todos', 'All'], 'Clima': ['Clima', 'Weather'],
  'Todo tranquilo por ahora. Te avisamos acá si algo cambia.': ['Tudo tranquilo por enquanto. Avisamos aqui se algo mudar.', 'All calm for now. We’ll let you know here if anything changes.'],
  'Avisos oficiales del INMET y reglas sobre los datos de ahora. Elegí cuáles ver en Perfil.': ['Avisos oficiais do INMET e regras sobre os dados de agora. Escolha quais ver no Perfil.', 'Official INMET alerts plus rules on current data. Choose which ones to see in Profile.'],

  // explorar
  'Buscar': ['Buscar', 'Search'], 'Playas, miradores, restaurantes…': ['Praias, mirantes, restaurantes…', 'Beaches, viewpoints, restaurants…'],
  'Todo': ['Tudo', 'All'], 'Miradores': ['Mirantes', 'Viewpoints'], 'Cultura': ['Cultura', 'Culture'], 'Compras': ['Compras', 'Shopping'],
  'Bajo techo': ['Coberto', 'Indoors'], 'Nada encontrado. Probá con otra palabra.': ['Nada encontrado. Tente outra palavra.', 'Nothing found. Try another word.'],
  'Lugares conocidos de la Isla. Lista inicial en revisión por el equipo; confirmá horarios en el lugar.': ['Lugares conhecidos da Ilha. Lista inicial em revisão pela equipe; confirme horários no local.', 'Well-known places on the Island. Initial list under review by our team; check opening hours on site.'],

  // perfil e boas-vindas
  'Idioma': ['Idioma', 'Language'], 'Tema': ['Tema', 'Theme'], 'Oscuro': ['Escuro', 'Dark'], 'Claro': ['Claro', 'Light'], 'Automático': ['Automático', 'Auto'],
  'El tema claro "Sol fuerte" se lee mejor en la playa, bajo el sol.': ['O tema claro "Sol forte" fica mais legível na praia, sob o sol.', 'The light "Bright sun" theme is easier to read at the beach, in the sun.'],
  'Qué mostrar en Avisos': ['O que mostrar em Avisos', 'What to show in Alerts'],
  'Lluvia y tormentas': ['Chuva e tempestades', 'Rain & storms'], 'UV alto y calor': ['UV alto e calor', 'High UV & heat'], 'Tránsito en los tramos': ['Trânsito nos trechos', 'Traffic on the roads'], 'Mar agitado y viento': ['Mar agitado e vento', 'Rough sea & wind'],
  'Los avisos oficiales del INMET se muestran siempre.': ['Os avisos oficiais do INMET aparecem sempre.', 'Official INMET alerts are always shown.'],
  'Playas favoritas': ['Praias favoritas', 'Favorite beaches'], 'Instalar en el celular': ['Instalar no celular', 'Install on your phone'],
  'En iPhone: tocá Compartir y después "Agregar a inicio".': ['No iPhone: toque em Compartilhar e depois em "Adicionar à Tela de Início".', 'On iPhone: tap Share, then "Add to Home Screen".'],
  'En el menú del navegador, tocá "Instalar app" o "Agregar a la pantalla de inicio".': ['No menu do navegador, toque em "Instalar app" ou "Adicionar à tela inicial".', 'In the browser menu, tap "Install app" or "Add to Home screen".'],
  'Tus elecciones quedan guardadas solo en este dispositivo.': ['Suas escolhas ficam salvas só neste aparelho.', 'Your choices are saved only on this device.'],
  'versión de prueba': ['versão de teste', 'test version'],
  'Elegí tu idioma': ['Escolha seu idioma', 'Choose your language'], 'Continuar': ['Continuar', 'Continue'],
  'Podés cambiarlo cuando quieras en Perfil.': ['Você pode mudar quando quiser no Perfil.', 'You can change it anytime in Profile.'],

  // mapa vivo (zoom por zona, hora, ubicación)
  'Zona del mapa': ['Zona do mapa', 'Map area'], 'Bahías': ['Baías', 'Bays'],
  'Acercar': ['Aproximar', 'Zoom in'], 'Alejar': ['Afastar', 'Zoom out'], 'Mi ubicación': ['Minha localização', 'My location'],
  'Hora del día': ['Hora do dia', 'Time of day'], 'Volver a ahora': ['Voltar para agora', 'Back to now'],
  'Vacía a esta hora': ['Vazia neste horário', 'Empty at this hour'], 'Ver playa': ['Ver praia', 'See beach'], 'libre': ['livre', 'free-flow'],
  'Créditos del mapa': ['Créditos do mapa', 'Map credits'], 'Abrir el mapa de ocupación': ['Abrir o mapa de lotação', 'Open the crowd map'],
  'Estás fuera de la Isla: el mapa muestra solo Florianópolis.': ['Você está fora da Ilha: o mapa mostra só Florianópolis.', 'You are outside the Island: the map only covers Florianópolis.'],
  'No pudimos ver tu ubicación. Revisá el permiso del navegador.': ['Não deu para ver sua localização. Confira a permissão do navegador.', 'We could not get your location. Check the browser permission.'],
  'De noche las playas están vacías. Mové la hora para ver cómo se llenan de día.': ['À noite as praias ficam vazias. Mude a hora para ver como enchem de dia.', 'At night the beaches are empty. Move the time to see how they fill up during the day.'],

  // 05/12/2026 · trânsito detalhado
  'Incidentes': ['Incidentes', 'Incidents'], 'Tiempos': ['Tempos', 'Travel times'], 'Normal': ['Normal', 'Normal'], 'habitual': ['habitual', 'usual'], 'desde': ['desde', 'since'],
  '{n} incidentes en la región.': ['{n} incidentes na região.', '{n} incidents in the area.'],
  'Accidentes, obras, vías cerradas y embotellamientos entre Palhoça y Bombinhas, informados por TomTom.': ['Acidentes, obras, vias fechadas e congestionamentos entre Palhoça e Bombinhas, informados pela TomTom.', 'Accidents, roadworks, closed roads and traffic jams between Palhoça and Gov. Celso Ramos, reported by TomTom.'],
  'Sin incidentes importantes ahora.': ['Sem incidentes importantes agora.', 'No major incidents right now.'],
  'No pudimos leer los incidentes ahora.': ['Não deu para ler os incidentes agora.', 'We could not load incidents right now.'],
  'Saliendo del Centro: tiempo en auto con el tránsito de ahora, comparado con lo habitual para esta hora.': ['Saindo do Centro: tempo de carro com o trânsito de agora, comparado com o habitual para este horário.', 'Leaving downtown: driving time with current traffic, compared with what is usual at this hour.'],
  'Vuelta al Centro: tiempo en auto con el tránsito de ahora, comparado con lo habitual para esta hora.': ['Volta ao Centro: tempo de carro com o trânsito de agora, comparado com o habitual para este horário.', 'Back to downtown: driving time with current traffic, compared with what is usual at this hour.'],
  'Los tiempos de viaje se calculan de 6h a 23h.': ['Os tempos de viagem são calculados das 6h às 23h.', 'Travel times are calculated from 6 am to 11 pm.'],
  'Calculado a las {h}.': ['Calculado às {h}.', 'Calculated at {h}.'],
  'Sur y aeropuerto': ['Sul e aeroporto', 'South & airport'], 'Centro y puentes': ['Centro e pontes', 'Downtown & bridges'], 'Palhoça': ['Palhoça', 'Palhoça'], 'Gob. Celso Ramos': ['Gov. Celso Ramos', 'Gov. Celso Ramos'],
  'Accidente': ['Acidente', 'Accident'], 'Embotellamiento': ['Congestionamento', 'Traffic jam'], 'Vía cerrada': ['Via fechada', 'Road closed'], 'Obras': ['Obras', 'Roadworks'],
  'Carril cerrado': ['Faixa fechada', 'Lane closed'], 'Calle inundada': ['Rua alagada', 'Flooded road'], 'Condición peligrosa': ['Condição perigosa', 'Dangerous conditions'],
  'Vehículo detenido': ['Veículo parado', 'Broken-down vehicle'], 'Incidente': ['Incidente', 'Incident'],

  // 05/12/2026 · vento, ar e zonas
  'Viento y aire': ['Vento e ar', 'Wind & air'], 'Ráfagas': ['Rajadas', 'Gusts'], 'Ráfaga máx. hoy': ['Rajada máx. hoje', 'Max gust today'], 'Visibilidad': ['Visibilidade', 'Visibility'],
  'Calidad del aire': ['Qualidade do ar', 'Air quality'], 'desde el {d}': ['de {d}', 'from {d}'],
  'Buena': ['Boa', 'Good'], 'Moderada': ['Moderada', 'Moderate'], 'Mala para sensibles': ['Ruim para sensíveis', 'Unhealthy for sensitive groups'], 'Mala': ['Ruim', 'Unhealthy'], 'Muy mala': ['Muito ruim', 'Very unhealthy'], 'Peligrosa': ['Perigosa', 'Hazardous'],
  'Viento fuerte: en el mar abierto, kayak y stand up quedan peligrosos. Buscá playas protegidas.': ['Vento forte: no mar aberto, caiaque e stand up ficam perigosos. Procure praias abrigadas.', 'Strong wind: kayaking and stand-up paddling on the open sea get dangerous. Look for sheltered beaches.'],
  'Por zona': ['Por zona', 'By area'], 'ahora · lluvia próx. 3 h': ['agora · chuva próx. 3 h', 'now · rain next 3 h'],
  'Última fila: viento en km/h y hacia dónde sopla la flecha.': ['Última linha: vento em km/h e para onde a seta sopra.', 'Last row: wind in km/h, blowing the way the arrow points.'],
  // 05/12/2026 · relatos e avisos no celular
  '¿Cómo está ahí?': ['Como está aí?', 'How is it there?'], 'si estás en la playa': ['se você está na praia', 'if you are at the beach'],
  '{n} personas en las últimas 3 h': ['{n} pessoas nas últimas 3 h', '{n} people in the last 3 h'], 'mar': ['mar', 'sea'], 'aguavivas': ['águas-vivas', 'jellyfish'],
  'Gente': ['Gente', 'People'], 'Mar': ['Mar', 'Sea'], 'Vacía': ['Vazia', 'Empty'], 'Llena': ['Cheia', 'Packed'], 'Movido': ['Mexido', 'Choppy'],
  'Hay aguavivas': ['Tem água-viva', 'Jellyfish around'], 'Enviar': ['Enviar', 'Send'], 'Anónimo. Ayuda a quien está por ir.': ['Anônimo. Ajuda quem está para ir.', 'Anonymous. Helps people about to go.'],
  '¡Gracias! Tu aviso ya ayuda a otros.': ['Obrigado! Seu aviso já ajuda outras pessoas.', 'Thanks! Your report already helps others.'],
  'Ya contaste hace poco. Probá de nuevo en un rato.': ['Você já contou há pouco. Tente de novo daqui a pouco.', 'You reported recently. Try again in a while.'],
  'No pudimos enviar ahora. Probá más tarde.': ['Não deu para enviar agora. Tente mais tarde.', 'We could not send it now. Try later.'],
  'Avisos en el celular': ['Avisos no celular', 'Phone alerts'],
  'Lluvia que llega, accidentes en las rutas, UV extremo y mar agitado. Nunca de madrugada.': ['Chuva chegando, acidentes nas rodovias, UV extremo e mar agitado. Nunca de madrugada.', 'Incoming rain, road accidents, extreme UV and rough sea. Never at night.'],
  'Los avisos en el celular funcionan en la versión publicada.': ['Os avisos no celular funcionam na versão publicada.', 'Phone alerts work on the published version.'],
  'Este navegador no recibe avisos. En iPhone, instalá la app en la pantalla de inicio primero.': ['Este navegador não recebe avisos. No iPhone, instale o app na tela inicial primeiro.', 'This browser cannot receive alerts. On iPhone, add the app to your home screen first.'],
  'Avisos apagados en este celular.': ['Avisos desligados neste celular.', 'Alerts turned off on this phone.'], 'Listo: te avisamos cuando haga falta.': ['Pronto: avisamos quando precisar.', 'Done: we will alert you when needed.'],
  'Permiso negado. Habilitalo en los ajustes del navegador.': ['Permissão negada. Ative nos ajustes do navegador.', 'Permission denied. Enable it in your browser settings.'],
  'No pudimos activar ahora. Probá de nuevo más tarde.': ['Não deu para ativar agora. Tente de novo mais tarde.', 'We could not turn it on now. Try again later.'],

  // 05/12/2026 · roteiros por perfil e Mi día
  'Mi día': ['Meu dia', 'My day'], '{n} días': ['{n} dias', '{n} days'], 'Opción {x}': ['Opção {x}', 'Option {x}'], 'Día {n} · {z}': ['Dia {n} · {z}', 'Day {n} · {z}'],
  'sin pronóstico todavía': ['sem previsão ainda', 'no forecast yet'], 'Guardar en mi día': ['Salvar no meu dia', 'Save to my day'],
  'Armado por reglas con el pronóstico, tu perfil y la distancia entre paradas, sin IA. Siempre lugares reales: confirmá horarios antes de ir.': ['Montado por regras com a previsão, seu perfil e a distância entre as paradas, sem IA. Sempre lugares reais: confirme horários antes de ir.', 'Built by rules from the forecast, your profile and the distance between stops, no AI. Always real places: check opening hours before going.'],
  '{n} km de la anterior': ['{n} km da anterior', '{n} km from the previous one'], 'Subir': ['Subir', 'Move up'], 'Bajar': ['Descer', 'Move down'], 'Quitar': ['Tirar', 'Remove'],
  'Sumá playas y lugares con el botón "Mi día" y ordenalos a tu gusto. Queda guardado solo en este celular.': ['Adicione praias e lugares com o botão "Meu dia" e organize do seu jeito. Fica salvo só neste celular.', 'Add beaches and places with the "My day" button and order them your way. It is saved on this phone only.'],
  'Recorrido aproximado: {n} km en línea recta.': ['Percurso aproximado: {n} km em linha reta.', 'Approximate route: {n} km as the crow flies.'],
  'Mi día en Floripa': ['Meu dia em Floripa', 'My day in Floripa'], 'Ver recorrido en el mapa': ['Ver percurso no mapa', 'See route on the map'],
  'Tu día está vacío. Mirá {a} o {b} y tocá "Mi día".': ['Seu dia está vazio. Veja {a} ou {b} e toque em "Meu dia".', 'Your day is empty. Check {a} or {b} and tap "My day".'],

  // 05/12/2026 · Explorar por categoria e detalhe do lugar
  'Comer': ['Comer', 'Eat'], 'De noche': ['À noite', 'Nightlife'], 'Secretos': ['Secretos', 'Hidden gems'], 'Escapadas': ['Bate-volta', 'Day trips'], 'Favoritos': ['Favoritos', 'Favorites'],
  'Secreto': ['Secreto', 'Hidden'], 'Top': ['Top', 'Top'], 'Toda la región': ['Toda a região', 'Whole area'], 'Sin filtro': ['Sem filtro', 'No filter'], 'Para chicos': ['Para crianças', 'For kids'],
  'Con lluvia': ['Com chuva', 'Rainy day'], 'Los más elegidos': ['Os mais procurados', 'Most popular'], 'Cerca de mí': ['Perto de mim', 'Near me'], 'Ordenado por distancia': ['Por distância', 'By distance'],
  '{n} lugares': ['{n} lugares', '{n} places'], 'Distancias y tiempos aproximados desde Florianópolis.': ['Distâncias e tempos aproximados a partir de Florianópolis.', 'Approximate distances and times from Florianópolis.'],
  'Playas, restaurantes, bares, senderos…': ['Praias, restaurantes, bares, trilhas…', 'Beaches, restaurants, bars, trails…'],
  'Todavía no tenés favoritos. Tocá el corazón en una playa o lugar.': ['Você ainda não tem favoritos. Toque no coração de uma praia ou lugar.', 'No favorites yet. Tap the heart on a beach or place.'],
  'Lugares con fuente pública. Lo marcado como nuevo todavía no fue revisado en el lugar: confirmá horarios antes de ir.': ['Lugares com fonte pública. O que é novo ainda não foi conferido no local: confirme horários antes de ir.', 'Places with a public source. New entries have not been checked on site yet: confirm opening hours before going.'],
  'No encontramos este lugar.': ['Não encontramos este lugar.', 'We could not find this place.'], 'Fácil': ['Fácil', 'Easy'], 'Difícil': ['Difícil', 'Hard'],
  'Sirve con lluvia': ['Serve com chuva', 'Works in the rain'], 'En favoritos': ['Nos favoritos', 'In favorites'], 'Favorito': ['Favorito', 'Favorite'], 'En mi día': ['No meu dia', 'In my day'], 'Sumar a mi día': ['Pôr no meu dia', 'Add to my day'],

  // 05/12/2026 · guias: SOS, dinheiro, guia
  'SOS y seguridad': ['SOS e segurança', 'SOS & safety'], 'Dinero y cambio': ['Dinheiro e câmbio', 'Money & exchange'], 'Guía práctica': ['Guia prático', 'Practical guide'],
  'Cambio': ['Câmbio', 'Exchange'], 'Guía': ['Guia', 'Guide'], 'Llamar': ['Ligar', 'Call'], 'Teléfono': ['Telefone', 'Phone'], 'Consulados': ['Consulados', 'Consulates'],
  'Las llamadas a estos números son gratis, también desde celular extranjero.': ['As ligações para esses números são gratuitas, também de celular estrangeiro.', 'Calls to these numbers are free, also from a foreign phone.'],
  'Salud 24 horas': ['Saúde 24 horas', '24-hour health care'], 'Más cerca de mí': ['Mais perto de mim', 'Nearest to me'], '24 h': ['24 h', '24 h'],
  'Mar seguro': ['Mar seguro', 'Safe sea'], 'Frases útiles con audio': ['Frases úteis com áudio', 'Useful phrases with audio'],
  'Información reunida de fuentes oficiales y de prensa; puede cambiar. Ante la duda, confirmá en el lugar.': ['Informação reunida de fontes oficiais e da imprensa; pode mudar. Na dúvida, confirme no local.', 'Information gathered from official and press sources; it may change. If in doubt, check on site.'],
  'Peso argentino': ['Peso argentino', 'Argentine peso'], 'Peso chileno': ['Peso chileno', 'Chilean peso'], 'Dólar': ['Dólar', 'US dollar'], 'Peso uruguayo': ['Peso uruguaio', 'Uruguayan peso'], 'Euro': ['Euro', 'Euro'],
  'Conversor': ['Conversor', 'Converter'], 'Cotización': ['Cotação', 'Rate'], 'Reales': ['Reais', 'Reais'], '1 real = {v}': ['1 real = {v}', '1 real = {v}'],
  'Cotización comercial de referencia: en casas de cambio y tarjetas el valor cambia.': ['Cotação comercial de referência: em casas de câmbio e cartões o valor muda.', 'Reference commercial rate: exchange offices and cards use different values.'],
  'Sin cotización por ahora.': ['Sem cotação no momento.', 'No exchange rate right now.'], 'Cómo pagar': ['Como pagar', 'How to pay'], 'Precios de referencia': ['Preços de referência', 'Reference prices'],
  'Cotización: AwesomeAPI (comercial), actualizada cada hora.': ['Cotação: AwesomeAPI (comercial), atualizada a cada hora.', 'Rates: AwesomeAPI (commercial), updated hourly.'],
  'Escapar de la multitud': ['Fugir da multidão', 'Beat the crowds'], 'Manejar en Brasil': ['Dirigir no Brasil', 'Driving in Brazil'], 'Transporte': ['Transporte', 'Getting around'], 'Frases útiles': ['Frases úteis', 'Useful phrases'],
  'Tocá el parlante para escuchar la frase en portugués.': ['Toque no alto-falante para ouvir a frase em português.', 'Tap the speaker to hear the phrase in Portuguese.'],
  'Mostrale la frase en portugués a quien te atienda.': ['Mostre a frase em português para quem atender você.', 'Show the Portuguese phrase to whoever is helping you.'], 'Escuchar': ['Ouvir', 'Listen'],

  // 05/12/2026 · detalhe da praia: vento, Plano B, informações
  'Protegida del viento': ['Abrigada do vento', 'Sheltered from the wind'], 'Viento de frente': ['Vento de frente', 'Onshore wind'], 'Viento de costado': ['Vento de lado', 'Cross-shore wind'],
  'El viento sopla desde la tierra: arena sin viento y mar más liso.': ['O vento sopra da terra: areia sem vento e mar mais liso.', 'The wind blows off the land: no wind on the sand and a smoother sea.'],
  'El viento viene del mar: más viento en la arena y mar picado.': ['O vento vem do mar: mais vento na areia e mar mexido.', 'The wind comes off the sea: windier sand and choppier water.'],
  'Viento de costado: algo de arena volando.': ['Vento de lado: um pouco de areia voando.', 'Cross-shore wind: some blowing sand.'],
  'Para volver sin tránsito, salí antes de las {h} o después de las 19h.': ['Para voltar sem trânsito, saia antes das {h} ou depois das 19h.', 'To drive back without traffic, leave before {h} or after 7 pm.'],
  'Más tips para escapar de la multitud': ['Mais dicas para fugir da multidão', 'More tips to escape the crowds'],
  'Se llega por sendero': ['O acesso é por trilha', 'Reached by trail'], 'Se llega en barco': ['O acesso é de barco', 'Reached by boat'], 'Hay que cruzar el río': ['É preciso atravessar o rio', 'You have to cross the river'],
  'Poco conocida: llevá agua y bajá tu basura.': ['Pouco conhecida: leve água e traga seu lixo de volta.', 'Little known: bring water and take your trash back.'],
  'Información nueva, todavía no revisada en el lugar.': ['Informação nova, ainda não conferida no local.', 'New information, not yet checked on site.'],
  'Fuente': ['Fonte', 'Source'], 'Compartir': ['Compartilhar', 'Share'], 'Protegidas del viento ahora': ['Abrigadas do vento agora', 'Sheltered from the wind now'],

  // 05/12/2026 · decisor "¿Adónde voy ahora?" e Plano B
  '¿Adónde voy ahora?': ['Pra onde eu vou agora?', 'Where should I go now?'], 'Ahora te conviene: {p}': ['Agora vale ir para: {p}', 'Best bet right now: {p}'],
  'De noche: dónde comer y salir': ['À noite: onde comer e sair', 'At night: where to eat and go out'],
  'Todos': ['Todos', 'Everyone'], 'En familia': ['Em família', 'Family'], 'En pareja': ['Em casal', 'Couple'], 'Solo': ['Sozinho', 'Solo'], 'Con amigos': ['Com amigos', 'Friends'],
  'Lo mejor': ['O melhor', 'Best overall'], 'Mar calmo': ['Mar calmo', 'Calm sea'], 'Poca gente': ['Pouca gente', 'Few people'],
  'Con auto': ['De carro', 'By car'], 'Sin auto': ['Sem carro', 'No car'],
  'Elegimos con el clima, el viento, el mar, el tránsito y la ocupación estimada de ahora. Sin inteligencia artificial: reglas a la vista.': ['Escolhemos com o clima, o vento, o mar, o trânsito e a lotação estimada de agora. Sem inteligência artificial: regras à vista.', 'We pick using the current weather, wind, sea, traffic and estimated crowds. No artificial intelligence: transparent rules.'],
  'La ocupación es una estimación del SC Explorer, no una medición.': ['A lotação é uma estimativa do SC Explorer, não uma medição.', 'Crowd levels are an SC Explorer estimate, not a measurement.'],
  'Las playas ya están vacías': ['As praias já estão vazias', 'The beaches are empty by now'],
  'Para esta hora, mirá dónde comer y salir. Mañana temprano volvé acá para elegir la playa.': ['Nesse horário, veja onde comer e sair. Amanhã cedo volte aqui para escolher a praia.', 'At this hour, check where to eat and go out. Come back early tomorrow to pick a beach.'],
  'Comer y salir': ['Comer e sair', 'Eat & go out'], 'Lluvia en todas las zonas': ['Chuva em todas as zonas', 'Rain in every area'], 'Hoy rinde más un plan bajo techo.': ['Hoje rende mais um programa coberto.', 'Today an indoor plan works better.'],
  'Otras opciones': ['Outras opções', 'Other options'],'Plan B si está llena': ['Plano B se estiver cheia', 'Plan B if it is packed'],
  'Llegá antes de las {h}: después se llena (estimación).': ['Chegue antes das {h}: depois enche (estimativa).', 'Arrive before {h}: it fills up after that (estimate).'],
  'Se vacía desde las {h} (estimación).': ['Esvazia a partir das {h} (estimativa).', 'It empties out from {h} (estimate).'],
  'Poca gente ahora (estimación)': ['Pouca gente agora (estimativa)', 'Few people now (estimate)'], 'Muy llena a esta hora (estimación)': ['Muito cheia neste horário (estimativa)', 'Very busy at this hour (estimate)'],
  'Protegida del viento {dir}': ['Abrigada do vento {dir}', 'Sheltered from the {dir} wind'], 'Viento de frente desde el mar ({n} km/h)': ['Vento de frente vindo do mar ({n} km/h)', 'Onshore wind from the sea ({n} km/h)'],
  'Olas de {o} m': ['Ondas de {o} m', '{o} m waves'], 'Mar agitado ({o} m)': ['Mar agitado ({o} m)', 'Rough sea ({o} m)'],
  'Lluvia probable en la zona': ['Chuva provável na zona', 'Rain likely in the area'], 'Sin lluvia prevista en la zona': ['Sem chuva prevista na zona', 'No rain expected in the area'],
  'Buena para chicos': ['Boa para crianças', 'Good for kids'], 'Escondida y poco conocida': ['Escondida e pouco conhecida', 'Hidden and little known'], 'Tranquila, para ir en pareja': ['Tranquila, para ir a dois', 'Quiet, good for couples'],
  'Movida, buena para ir en grupo': ['Movimentada, boa para ir em grupo', 'Lively, good for groups'], 'Para explorar a pie': ['Para explorar a pé', 'Great to explore on foot'], 'Tranquila para ir solo': ['Tranquila para ir sozinho', 'Quiet for going solo'],
  'Se llega por sendero: tarde para ir hoy': ['O acesso é por trilha: tarde para ir hoje', 'Reached by trail: too late to go today'],
  'Tránsito pesado para llegar (+{n} min)': ['Trânsito pesado para chegar (+{n} min)', 'Heavy traffic to get there (+{n} min)'], '~{n} min en auto desde el Centro': ['~{n} min de carro desde o Centro', '~{n} min by car from downtown'],
  'Clima: WeatherAPI. Mar y mareas: Open-Meteo (modelo). Las mareas son de previsión: pueden variar unos minutos.': ['Clima: WeatherAPI. Mar e marés: Open-Meteo (modelo). As marés são previsão: podem variar alguns minutos.', 'Weather: WeatherAPI. Sea and tides: Open-Meteo (model). Tides are a forecast and may vary by a few minutes.'],

  // perfil de viagem (primeira entrada)
  'Tu perfil de viaje': ['Seu perfil de viagem', 'Your trip profile'], 'Configuremos tu perfil': ['Vamos configurar seu perfil', "Let's set up your profile"],
  'Configurá tu perfil': ['Configure seu perfil', 'Set up your profile'], 'Configurá tu perfil para recibir mejores sugerencias': ['Configure seu perfil para receber sugestões melhores', 'Set up your profile for better suggestions'],
  'Configurar ahora': ['Configurar agora', 'Set up now'], 'Editar perfil': ['Editar perfil', 'Edit profile'], 'Ahora no': ['Agora não', 'Not now'], 'Siguiente': ['Próximo', 'Next'], 'Saltar esta': ['Pular esta', 'Skip this'],'Atrás': ['Voltar', 'Back'], 'Listo': ['Pronto', 'Done'],
  'Paso {n} de {m}': ['Passo {n} de {m}', 'Step {n} of {m}'], 'Podés marcar varias': ['Pode marcar várias', 'You can pick several'], 'Revisar respuestas': ['Revisar respostas', 'Review answers'],
  'Ver mis sugerencias': ['Ver minhas sugestões', 'See my suggestions'], '¡Listo! Ya conocemos tu viaje': ['Pronto! Já conhecemos sua viagem', 'All set! Now we know your trip'],
  'Cinco preguntas rápidas para darte las mejores sugerencias. Todo queda solo en tu celular.': ['Cinco perguntas rápidas para dar as melhores sugestões. Tudo fica só no seu celular.', 'Five quick questions to give you the best suggestions. Everything stays on your phone.'],
  'Cinco preguntas rápidas: con quién viajás, tu ritmo, qué te gusta y cómo te movés.': ['Cinco perguntas rápidas: com quem você viaja, seu ritmo, do que gosta e como se locomove.', 'Five quick questions: who you travel with, your pace, what you like and how you get around.'],
  'Con esto elegimos playas, horarios, itinerarios y lugares para vos. Podés cambiarlo cuando quieras en Perfil.': ['Com isso escolhemos praias, horários, roteiros e lugares para você. Dá para mudar quando quiser em Perfil.', 'We use this to pick beaches, times, itineraries and places for you. Change it anytime in Profile.'],
  'Sugerencias según tu ritmo, tus gustos y dónde te hospedás.': ['Sugestões conforme seu ritmo, seus gostos e onde você está hospedado.', 'Suggestions based on your pace, your tastes and where you are staying.'],
  '¿Con quién viajás?': ['Com quem você viaja?', 'Who are you traveling with?'], '¿Qué edad tienen los chicos?': ['Qual a idade das crianças?', 'How old are the kids?'],
  '¿Cómo querés tus días?': ['Como você quer seus dias?', 'How do you want your days?'], '¿Y el fin de semana?': ['E no fim de semana?', 'And on the weekend?'],
  '¿Qué querés de este viaje?': ['O que você quer desta viagem?', 'What do you want from this trip?'], '¿Qué te gusta?': ['Do que você gosta?', 'What do you like?'],
  '¿Cómo te movés?': ['Como você se locomove?', 'How do you get around?'], '¿Dónde te hospedás?': ['Onde você está hospedado?', 'Where are you staying?'], '¿A qué hora arrancás el día?': ['A que horas você começa o dia?', 'What time do you start your day?'],
  'Bebés (0 a 3)': ['Bebês (0 a 3)', 'Babies (0 to 3)'], 'Chicos (4 a 10)': ['Crianças (4 a 10)', 'Kids (4 to 10)'], 'Adolescentes': ['Adolescentes', 'Teenagers'],
  'Tranquilos, sin apuro': ['Tranquilos, sem pressa', 'Relaxed, no rush'], 'Un poco de todo': ['Um pouco de tudo', 'A bit of everything'], 'A full, mucho para hacer': ['A mil, muita coisa para fazer', 'Packed, lots to do'],
  'Más tranquilo': ['Mais tranquilo', 'Quieter'], 'Igual que en la semana': ['Igual à semana', 'Same as weekdays'], 'Más movido': ['Mais agitado', 'Livelier'],
  'Aprovechar al máximo': ['Aproveitar ao máximo', 'Make the most of it'], 'Descansar y desconectar': ['Descansar e desconectar', 'Rest and unplug'], 'Conocer y comer bien': ['Conhecer e comer bem', 'Explore and eat well'], 'Salir y divertirme': ['Sair e me divertir', 'Go out and have fun'],
  'Naturaleza y senderos': ['Natureza e trilhas', 'Nature and trails'], 'Comer bien': ['Comer bem', 'Good food'], 'Noche y bares': ['Noite e bares', 'Nightlife and bars'], 'Historia y cultura': ['História e cultura', 'History and culture'],
  'Surf y deportes de agua': ['Surfe e esportes aquáticos', 'Surf and water sports'], 'Miradores y fotos': ['Mirantes e fotos', 'Viewpoints and photos'], 'Lugares escondidos': ['Lugares escondidos', 'Hidden spots'],
  'Auto (propio o alquilado)': ['Carro (próprio ou alugado)', 'Car (own or rented)'], 'Uber o taxi': ['Uber ou táxi', 'Uber or taxi'], 'Colectivo': ['Ônibus', 'Bus'], 'A pie o en bici': ['A pé ou de bicicleta', 'On foot or by bike'],
  'São José / Continente': ['São José / Continente', 'São José / Mainland'], 'Todavía no sé': ['Ainda não sei', "I don't know yet"],
  'Temprano: playa antes de las 9': ['Cedo: praia antes das 9', 'Early: beach before 9'], 'Ni muy temprano ni muy tarde': ['Nem muito cedo nem muito tarde', 'Not too early, not too late'], 'Me gusta dormir': ['Gosto de dormir', 'I like to sleep in'],
  'Con movimiento, como te gusta': ['Com movimento, como você gosta', 'Lively, just how you like it'], 'Olas para surfear ({o} m)': ['Ondas para surfar ({o} m)', 'Surfable waves ({o} m)'],
  'Cerca de donde te hospedás': ['Perto de onde você está hospedado', 'Close to where you are staying'], 'Llegás en colectivo': ['Dá para chegar de ônibus', 'Reachable by bus'],

  // Hablá en portugués
  'Hablá en portugués': ['Fale em português', 'Speak Portuguese'], 'Traducir desde': ['Traduzir de', 'Translate from'],
  'Tocá la frase y el celular la dice por vos: pedidos, playa, taxi, farmacia.': ['Toque na frase e o celular fala por você: pedidos, praia, táxi, farmácia.', 'Tap a phrase and your phone says it for you: orders, beach, taxi, pharmacy.'],
  'Tocá "Escuchar" y el celular dice la frase en portugués. Con "Mostrar" la ves en grande para enseñarla.': ['Toque em "Ouvir" e o celular fala a frase em português. Com "Mostrar" ela aparece grande para você mostrar.', 'Tap "Listen" and your phone says the phrase in Portuguese. "Show" displays it large so you can show it.'],
  'Tu navegador no tiene voz: tocá "Mostrar" y enseñá la frase en grande.': ['Seu navegador não tem voz: toque em "Mostrar" e mostre a frase em tamanho grande.', 'Your browser has no voice: tap "Show" and show the phrase in large text.'],
  'La voz es la del propio celular: funciona sin internet si tu teléfono tiene la voz en portugués instalada.': ['A voz é a do próprio celular: funciona sem internet se o telefone tiver a voz em português instalada.', "The voice is your phone's own: it works offline if a Portuguese voice is installed."],
  'Armá tu pedido': ['Monte seu pedido', 'Build your order'], 'Elegí qué querés y cuántos: armamos la frase en portugués.': ['Escolha o que quer e quantos: montamos a frase em português.', 'Pick what you want and how many: we build the sentence in Portuguese.'],
  '¿Qué querés?': ['O que você quer?', 'What would you like?'], '¿Cuántos?': ['Quantos?', 'How many?'], '¿Algún detalle?': ['Algum detalhe?', 'Any details?'], 'Menos': ['Menos', 'Fewer'], 'Más': ['Mais', 'More'],
  'Sumar otro producto al pedido': ['Adicionar outro produto ao pedido', 'Add another item to the order'], 'Ya en el pedido': ['Já no pedido', 'Already in the order'], 'Empezar otro pedido': ['Começar outro pedido', 'Start a new order'],
  'Tocá un producto para armar la frase.': ['Toque num produto para montar a frase.', 'Tap an item to build the sentence.'], 'En portugués': ['Em português', 'In Portuguese'], 'Mostrar': ['Mostrar', 'Show'], 'Cerrar': ['Fechar', 'Close'],
  'Frase en grande': ['Frase em tamanho grande', 'Phrase in large text'], 'Frases por situación': ['Frases por situação', 'Phrases by situation'],
  'Respuestas comunes que te van a decir, con lo que significan.': ['Respostas comuns que vão te dizer, com o significado.', "Common replies you'll hear, with what they mean."],
  'Lo básico': ['O básico', 'The basics'], 'Playa y vendedores': ['Praia e ambulantes', 'Beach and vendors'], 'Restaurante': ['Restaurante', 'Restaurant'], 'Bar': ['Bar', 'Bar'],
  'Compras y mercado': ['Compras e mercado', 'Shopping and groceries'], 'Taxi, Uber y colectivo': ['Táxi, Uber e ônibus', 'Taxi, Uber and bus'], 'Alojamiento': ['Hospedagem', 'Accommodation'],
  'Farmacia y salud': ['Farmácia e saúde', 'Pharmacy and health'], 'Direcciones': ['Direções', 'Directions'], 'Lo que vas a escuchar': ['O que você vai ouvir', "What you'll hear"],
  'Emergencia y policía': ['Emergência e polícia', 'Emergency and police'], 'Dinero, Pix y cambio': ['Dinheiro, Pix e câmbio', 'Money, Pix and exchange'],

  // colectivo (transporte público)
  'Colectivo: cómo llegar a cada playa': ['Ônibus: como chegar a cada praia', 'Bus: how to reach each beach'], 'Cómo llegar en colectivo': ['Como chegar de ônibus', 'Getting there by bus'],
  'Todo sobre el colectivo': ['Tudo sobre o ônibus', 'All about the bus'], 'cambiás en': ['troca no', 'change at'], 'Por playa': ['Por praia', 'By beach'], 'Terminales': ['Terminais', 'Terminals'], 'Otras ciudades': ['Outras cidades', 'Other cities'],
  'Apps para ver el colectivo': ['Apps para acompanhar o ônibus', 'Apps to track the bus'], 'Sin datos para esta zona todavía.': ['Ainda sem dados para esta zona.', 'No data for this area yet.'],
  'Con la integración pagás una vez y cambiás de colectivo dentro de la terminal.': ['Com a integração você paga uma vez e troca de ônibus dentro do terminal.', 'With integration you pay once and switch buses inside the terminal.'],
  'Palhoça, São José, Biguaçu y Gob. Celso Ramos tienen sus propias empresas de colectivo, con otra tarifa.': ['Palhoça, São José, Biguaçu e Gov. Celso Ramos têm empresas de ônibus próprias, com outra tarifa.', 'Palhoça, São José, Biguaçu and Gov. Celso Ramos have their own bus companies, with a different fare.'],
  'Líneas y horarios cambian: confirmá en la app o en la terminal antes de salir.': ['Linhas e horários mudam: confirme no app ou no terminal antes de sair.', 'Routes and times change: check the app or the terminal before you go.'],
  'Líneas, terminales, tarifa y buses a Palhoça, São José, Biguaçu y Gob. Celso Ramos.': ['Linhas, terminais, tarifa e ônibus para Palhoça, São José, Biguaçu e Gov. Celso Ramos.', 'Routes, terminals, fares and buses to Palhoça, São José, Biguaçu and Gov. Celso Ramos.'],
  'Te movés en colectivo: en "¿Adónde voy ahora?" priorizamos playas con línea directa.': ['Você anda de ônibus: em "Para onde vou agora?" priorizamos praias com linha direta.', 'You get around by bus: in "Where should I go now?" we prioritize beaches with a direct route.'],

  // tránsito: rutas, avenidas y caminos a las playas
  'Ciudad': ['Cidade', 'City'], 'Vías': ['Vias', 'Roads'], 'Rutas (BR y SC)': ['Rodovias (BR e SC)', 'Highways (BR and SC)'], 'Avenidas y calles principales': ['Avenidas e ruas principais', 'Main avenues and streets'],
  'Centro y Continente': ['Centro e Continente', 'Downtown & Mainland'], 'Caminos a las playas': ['Acessos às praias', 'Roads to the beaches'], 'Camino a las playas': ['Acessos às praias', 'Beach roads'], 'Todo fluye en esta zona.': ['Tudo fluindo nesta zona.', 'Traffic is flowing in this area.'],
  'Sin demoras en las rutas y avenidas principales.': ['Sem demoras nas rodovias e avenidas principais.', 'No delays on the main highways and avenues.'], '{n} min': ['{n} min', '{n} min'], '{n} puntos lentos': ['{n} pontos lentos', '{n} slow spots'], '1 punto lento': ['1 ponto lento', '1 slow spot'],
  'Rutas y avenidas: tiempo para recorrer la vía ahora, comparado con la vía libre. Los caminos a las playas se miden hacia la playa a la mañana y de vuelta desde las 15h.': ['Rodovias e avenidas: tempo para percorrer a via agora, comparado com a via livre. Os acessos às praias são medidos indo para a praia de manhã e na volta a partir das 15h.', 'Highways and avenues: time to drive the road now, compared with free flow. Beach roads are measured toward the beach in the morning and on the way back from 3 pm.'],
};
