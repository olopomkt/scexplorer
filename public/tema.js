// Tema antes do primeiro desenho (evita o piscar de cor). Arquivo próprio: a CSP do vercel.json não aceita script inline.
try {
  var t = JSON.parse(localStorage.getItem('sce-tema') || 'null');
  var q = new URLSearchParams(location.search).get('tema');
  if (q === 'claro' || q === 'escuro') t = q;
  if (t === 'claro' || (!t && matchMedia('(prefers-color-scheme: light)').matches)) document.documentElement.dataset.theme = 'light';
} catch (e) { /* modo privado */ }
