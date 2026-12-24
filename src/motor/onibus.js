// Como chegar de ônibus numa praia: linha municipal (Consórcio Fênix) ou, nas praias de Palhoça e GCR,
// a linha intermunicipal que leva até lá. Mesma forma para as duas: { linhas, troca, texto, fonte, empresa? }.
import { ONIBUS_PRAIA, INTERMUNICIPAL } from '../conteudo/transporte.js';

const juntar = (...l) => l.filter(Boolean).join(' · ');
export function onibusDaPraia(id) {
  if (ONIBUS_PRAIA[id]) return ONIBUS_PRAIA[id];
  const x = INTERMUNICIPAL.find((i) => (i.praias || []).includes(id));
  if (!x) return null;
  const sai = { es: 'Salida:', pt: 'Saída:', en: 'Departs from:' };
  const txt = (l) => [juntar(x.empresa, x.sai_de?.[l] && `${sai[l]} ${x.sai_de[l]}`, x.tarifa) + '.', x.pagamento?.[l], x.nota?.[l]].filter(Boolean).join(' ');
  return { linhas: x.linhas || [], troca: null, empresa: x.empresa, texto: { es: txt('es'), pt: txt('pt'), en: txt('en') }, fonte: x.fonte, intermunicipal: true };
}
export const temOnibus = (id) => !!onibusDaPraia(id);
