// Qual zona de clima vale para esta pessoa: a que ela tocou em "Por zona" (só nesta visita) → a localização, se já
// permitida (cidade.js nunca pede) → a hospedagem do perfil → o Centro de Florianópolis.
import { climaNaZona } from '../motor/clima-zona.js';
import { optsPerfil } from '../motor/perfil.js';
import { zonaAtual } from './cidade.js';

let tocada = null;
export const escolherZona = (z) => { tocada = z; };
export const zonaDoClima = () => tocada || zonaAtual() || optsPerfil().base || 'centro';

let memo = {};
export function climaLocal(estado) {
  if (!estado) return estado;
  const zona = zonaDoClima();
  if (memo.estado !== estado || memo.zona !== zona) memo = { estado, zona, saida: climaNaZona(estado, zona) };
  return memo.saida;
}
