// Dicionário da revisão dos Itinerarios (16/12/2026): o "por qué" de cada parada, trânsito ao vivo, alerta do INMET,
// o dia que já começou e a ordem de "Mi día". Chave em espanhol rioplatense (voseo) → [pt-BR, en]. Entra em textos.js.
export const DR = {
  // por que a parada foi escolhida (motor/roteiro.js → motivo)
  'Salí a las {h} para llegar antes del atardecer.': ['Saia às {h} para chegar antes do pôr do sol.', 'Leave at {h} to get there before sunset.'],
  'Mira al oeste: el sol cae sobre el agua.': ['Fica de frente para o oeste: o sol se põe sobre a água.', 'It faces west: the sun sets over the water.'],
  'Cenás donde ves el atardecer: sin manejar en la hora pico.': ['Você janta onde vê o pôr do sol: sem dirigir na hora do pico.', 'You have dinner where you watch the sunset: no driving at rush hour.'],
  'Bajo techo: a esa hora se espera lluvia.': ['Coberto: nesse horário a previsão é de chuva.', 'Indoors: rain is expected at that time.'],
  'Viento {d}: esta playa queda protegida.': ['Vento {d}: esta praia fica protegida.', '{d} wind: this beach is sheltered.'],
  'Olas de {n} m: buen día para surfear.': ['Ondas de {n} m: bom dia para surfar.', '{n} m waves: a good day to surf.'],
  'Mar calmo, bueno para los chicos.': ['Mar calmo, bom para as crianças.', 'Calm water, good for kids.'],
  'Temprano todavía hay lugar en la arena.': ['Cedo ainda tem lugar na areia.', 'Early on there is still room on the sand.'],
  'Abierto a esa hora: cierra a las {h}.': ['Aberto nesse horário: fecha às {h}.', 'Open at that time: closes at {h}.'],
  'Cerca del atardecer: no manejás lejos de noche.': ['Perto do pôr do sol: você não dirige longe à noite.', 'Close to the sunset spot: no long drive at night.'],
  'Queda de camino a la próxima parada.': ['Fica no caminho para a próxima parada.', 'It is on the way to the next stop.'],
  'Cerca de la parada anterior: no perdés tiempo en el auto.': ['Perto da parada anterior: você não perde tempo no carro.', 'Close to the previous stop: no time lost in the car.'],
  'Cerca de donde te hospedás.': ['Perto de onde você está hospedado.', 'Close to where you are staying.'],
  'Pensado para ir en familia.': ['Pensado para ir em família.', 'Made for families.'],
  'Ideal para ir en pareja.': ['Ideal para ir a dois.', 'Ideal for couples.'],
  'Para disfrutar con amigos.': ['Para curtir com os amigos.', 'Great with friends.'],
  'Ideal para ir solo.': ['Ideal para ir sozinho.', 'Ideal on your own.'],
  'Un lugar escondido, con menos gente.': ['Um lugar escondido, com menos gente.', 'A hidden spot, with fewer people.'],
  'Un clásico de Floripa.': ['Um clássico de Floripa.', 'A Floripa classic.'],
  // direção do vento (no meio da frase "Viento {d}: …")
  'del norte|viento': ['norte', 'North'], 'del noreste|viento': ['nordeste', 'Northeast'], 'del este|viento': ['leste', 'East'],
  'del sureste|viento': ['sudeste', 'Southeast'], 'del sur|viento': ['sul', 'South'], 'del suroeste|viento': ['sudoeste', 'Southwest'],
  'del oeste|viento': ['oeste', 'West'], 'del noroeste|viento': ['noroeste', 'Northwest'],

  // alertas e notas do dia
  'Tránsito ahora: {via} con {n} min de demora. Salí con tiempo.': ['Trânsito agora: {via} com {n} min de atraso. Saia com folga.', 'Traffic now: {via} with a {n}-minute delay. Leave early.'],
  'Armamos lo que queda del día, desde las {h}.': ['Montamos o que resta do dia, a partir das {h}.', 'We planned the rest of the day, from {h}.'],
  'Por hoy ya está: mirá el plan de mañana.': ['Por hoje é isso: veja o plano de amanhã.', "That's it for today: check tomorrow's plan."],
  'Alerta del INMET para este día: sacamos senderos, cascadas y paseos en barco.': ['Alerta do INMET para este dia: tiramos trilhas, cachoeiras e passeios de barco.', 'INMET alert for this day: we left out trails, waterfalls and boat trips.'],
  'Alerta de viento del INMET: preferimos playas de mar calmo.': ['Alerta de vento do INMET: preferimos praias de mar calmo.', 'INMET wind alert: we chose calm-water beaches.'],
  'Cambia cada día: no repetimos lo que te sugerimos en los últimos días.': ['Muda a cada dia: não repetimos o que sugerimos nos últimos dias.', 'It changes every day: we do not repeat what we suggested in the last few days.'],
  'Armado por reglas con el pronóstico, el viento de cada zona, el tránsito de ahora, los horarios de apertura, tu perfil y el camino entre paradas, sin IA: el atardecer va donde el sol cae sobre el agua y evitamos cruzar el puente en hora pico. Confirmá horarios antes de ir.': [
    'Montado por regras com a previsão, o vento de cada zona, o trânsito de agora, os horários de funcionamento, o seu perfil e o caminho entre as paradas, sem IA: o pôr do sol fica onde o sol se põe sobre a água e evitamos cruzar a ponte no horário de pico. Confirme os horários antes de ir.',
    'Built by rules from the forecast, the wind in each area, current traffic, opening hours, your profile and the route between stops, with no AI: sunset goes where the sun sets over the water and we avoid crossing the bridge at rush hour. Check opening hours before you go.'],

  // Mi día
  'Ordenar por cercanía (−{n} km)': ['Ordenar por proximidade (−{n} km)', 'Sort by distance (−{n} km)'],
  'cruza el puente': ['cruza a ponte', 'crosses the bridge'],
  'Recorrido aproximado: {n} km.': ['Percurso aproximado: {n} km.', 'Approximate route: {n} km.'],
};
