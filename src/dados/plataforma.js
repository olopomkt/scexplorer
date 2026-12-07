// Onde o app está rodando: instalado ou no navegador, iPhone/Android/computador e um nome legível do aparelho.
const ua = () => navigator.userAgent || '';

// Instalado = aberto pelo ícone (display-mode standalone/fullscreen) ou, no iPhone, navigator.standalone.
export function estaInstalado() {
  try {
    if (navigator.standalone === true) return true;
    return ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some((m) => matchMedia(`(display-mode: ${m})`).matches);
  } catch { return false; }
}
export const ehIPad = () => /iPad/.test(ua()) || (/Macintosh/.test(ua()) && navigator.maxTouchPoints > 1);
export const ehIOS = () => /iPhone|iPod/.test(ua()) || ehIPad();
export const ehAndroid = () => /Android/.test(ua());
export const ehCelular = () => ehIOS() || ehAndroid() || /Mobi/.test(ua());
/** 'ios' | 'android' | 'desktop' */
export const plataforma = () => (ehIOS() ? 'ios' : ehAndroid() ? 'android' : 'desktop');
// iOS 16.4+ recebe push, mas só com o app instalado na Tela de Início.
export function versaoIOS() {
  const m = /OS (\d+)_(\d+)/.exec(ua()) || /Version\/(\d+)\.(\d+)/.exec(ua());
  return m ? +m[1] + +m[2] / 100 : null;
}
export function navegador() {
  const u = ua();
  if (/SamsungBrowser/.test(u)) return 'Samsung Internet';
  if (/EdgA?\/|EdgiOS/.test(u)) return 'Edge';
  if (/OPR\/|Opera|OPT\//.test(u)) return 'Opera';
  if (/Firefox|FxiOS/.test(u)) return 'Firefox';
  if (/CriOS|Chrome\//.test(u)) return 'Chrome';
  if (/Safari\//.test(u)) return 'Safari';
  return 'Navegador';
}
export function sistema() {
  const u = ua();
  if (/iPhone|iPod/.test(u)) return 'iPhone';
  if (ehIPad()) return 'iPad';
  if (/Android/.test(u)) return 'Android';
  if (/Windows/.test(u)) return 'Windows';
  if (/CrOS/.test(u)) return 'Chromebook';
  if (/Mac OS X|Macintosh/.test(u)) return 'Mac';
  if (/Linux/.test(u)) return 'Linux';
  return 'Dispositivo';
}
/** "iPhone · Safari", "Android · Chrome (app)" */
export const nomeAparelho = () => `${sistema()} · ${navegador()}${estaInstalado() ? ' (app)' : ''}`;
