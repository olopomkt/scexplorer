// O mínimo do navegador para importar módulos do app no Node (prefs.js lê a URL e o localStorage na carga).
// Importe ANTES de qualquer módulo de src/ (os imports rodam na ordem em que aparecem).
if (!globalThis.location) globalThis.location = { search: '', pathname: '/', href: 'http://localhost/' };
if (!globalThis.matchMedia) globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
if (!globalThis.localStorage) {
  const m = new Map();
  globalThis.localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
