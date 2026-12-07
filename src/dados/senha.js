// Força da senha (sem biblioteca): comprimento, variedade e armadilhas comuns (sequência, repetição, o e-mail).
// Devolve { nivel: 0..4, rotulo, dica, ok }. ok = pode salvar (8+ caracteres e pelo menos "Aceptable").
const COMUNS = ['password', 'contraseña', 'contrasena', 'senha', 'qwerty', 'qwertyui', 'iloveyou', 'florianopolis', 'floripa', 'scexplorer', 'brasil', 'argentina', 'admin123', 'abc12345', 'teste123', 'password1', '12345678', '123456789', '11111111', '00000000'];
const SEQ = /(0123|1234|2345|3456|4567|5678|6789|7890|abcd|bcde|qwer|wert|asdf|sdfg|zxcv)/i;
export const MIN_SENHA = 8;

export function forcaSenha(s, email = '') {
  if (!s) return { nivel: 0, rotulo: '', dica: 'Usá 8 caracteres o más.', ok: false };
  let pts = 0;
  if (s.length >= MIN_SENHA) pts++;
  if (s.length >= 12) pts++;
  if (s.length >= 16) pts++;
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(s)).length;
  if (classes >= 2) pts++;
  if (classes >= 3) pts++;
  const local = String(email).split('@')[0].toLowerCase();
  const fraca = /^(.)\1+$/.test(s) || COMUNS.includes(s.toLowerCase()) || SEQ.test(s) || (local.length >= 3 && s.toLowerCase().includes(local));
  if (fraca) pts = Math.min(pts, 1);
  if (s.length < MIN_SENHA) pts = Math.min(pts, 1);
  const nivel = Math.max(1, Math.min(4, pts));
  const rotulo = ['', 'Débil', 'Aceptable', 'Fuerte', 'Muy fuerte'][nivel];
  const dica = s.length < MIN_SENHA ? 'Usá 8 caracteres o más.'
    : fraca ? 'Evitá secuencias, repeticiones y tu e-mail.'
      : nivel < 3 ? 'Sumá mayúsculas, números o símbolos para hacerla más fuerte.'
        : 'Buena contraseña.';
  return { nivel, rotulo, dica, ok: s.length >= MIN_SENHA && nivel >= 2 };
}
