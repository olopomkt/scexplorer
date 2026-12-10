// Gera src/conteudo/produtos.js (catálogo da loja "Guías premium") a partir da linha de produtos do squad de conteúdo:
// D:\INFOPRODUTOS\SC Explorer\PRODUTOS\_fonte\linha.mjs (nome, promessa e preço) + os HTML de cada guia.
// Regra: um guia NOVO só sai de "pendente" quando o LINHA.md existe E o HTML trilíngue <id>/<id>.html existe. Os 3 guias que já
// existiam (existente: true) nunca ficam pendentes. O pack fica pendente enquanto algum dos 8 estiver.
// Uso: node scripts/sincronizar-produtos.mjs [pasta-dos-produtos]
import { existsSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PASTA = process.argv[2] || 'D:/INFOPRODUTOS/SC Explorer/PRODUTOS';
const saida = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'conteudo', 'produtos.js');
const { PRODUTOS, ORDEM, PACK } = await import(pathToFileURL(join(PASTA, '_fonte', 'linha.mjs')).href);
const temLinha = existsSync(join(PASTA, 'LINHA.md'));
// desde 10/12: um arquivo por guia com os 3 idiomas (o gerador confere que os 3 estão completos)
const temHtml = (id) => existsSync(join(PASTA, id, `${id}.html`));

const guias = ORDEM.map((id) => {
  const p = PRODUTOS[id];
  const pendente = !p.existente && !(temLinha && temHtml(id));
  return { id, usd: p.usd, nome: p.nome, linha: p.linha, pendente };
});
const pack = { id: PACK.id, usd: PACK.usd, cheio: PACK.cheio, nome: PACK.nome, linha: PACK.linha, pack: true, pendente: guias.some((g) => g.pendente) };

const js = `// Catálogo da loja "Guías premium" do app. GERADO por scripts/sincronizar-produtos.mjs a partir de
// D:\\INFOPRODUTOS\\SC Explorer\\PRODUTOS\\_fonte\\linha.mjs — não edite à mão: rode o script de novo.
// pendente = ainda não à venda (sem LINHA.md ou sem o HTML trilíngue). Preço em dólar (US$). O pack libera os 8 guias.
// Gerado em ${new Date().toISOString().slice(0, 10)} · LINHA.md ${temLinha ? 'presente' : 'AUSENTE'}.

export const GUIAS = ${JSON.stringify(guias, null, 2)};

export const PACK = ${JSON.stringify(pack, null, 2)};

export const PRODUTOS = [...GUIAS, PACK];
export const produto = (id) => PRODUTOS.find((p) => p.id === id) || null;
`;
writeFileSync(saida, js);
console.log(`produtos.js: ${guias.length} guias (${guias.filter((g) => g.pendente).length} pendentes) + pack${pack.pendente ? ' (pendente)' : ''} · LINHA.md ${temLinha ? 'presente' : 'ausente'}`);
