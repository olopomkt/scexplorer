"""Auditoria dos links do Google Maps (gratuita: Playwright headless, sem API paga).

Para cada item (id, nome, tipo, cat, cidade, bairro, endereco, lat, lon) busca no Maps,
escolhe a ficha certa (nome parecido + distância às nossas coordenadas) e devolve o veredito:
  ok | fechado_permanente | fechado_temporario | divergente | nao_encontrado
com título, categoria, endereço, nota, nº de avaliações, CID (link https://www.google.com/maps?cid=<n>),
place_id (quando o Maps manda na resposta), coordenadas da ficha e distância.

Uso:
  python scripts/auditar-maps.py itens.json saida.json [--parte K --total N] [--ids a,b,c] [--refazer]
  python scripts/auditar-maps.py --juntar saida.json parte0.json parte1.json ...
  python scripts/auditar-maps.py --testar-cid saida.json id1,id2,id3

Retomada: a saída é regravada a cada item; ao rodar de novo, os ids já presentes são pulados
(use --refazer para refazer os ids passados em --ids).
Bloqueio (página /sorry ou "tráfego incomum"): o script salva, para e sai com código 2. Espere e rode de novo.
Rota validada: ~/.claude/playbooks/squad-automacao/maps-playwright.md (UA de Chrome comum +
--disable-blink-features=AutomationControlled; sem isso o Google serve a visão limitada).
"""
import base64, json, math, os, random, re, struct, sys, time, unicodedata, difflib, urllib.parse
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36"
CIDADE_PADRAO = "Florianópolis"
# lugar natural: status de funcionamento não se aplica; tolerância maior de distância (praia/parque são extensos)
NATURAIS = {"praia", "trilha", "mirante", "cachoeira", "ilha", "natureza", "parque", "lagoa"}
PREFIXO = {"praia": "Praia", "trilha": "Trilha", "mirante": "Mirante", "cachoeira": "Cachoeira", "ilha": "Ilha"}
LIMITE_M = 1500
LIMITE_NATURAL_M = 3000
# palavras genéricas que não identificam o lugar
GENERICAS = set("""restaurante restaurant bar e de da do das dos di la el los las the and praia trilha mirante
cachoeira ilha parque pizzaria pizza cafe cafeteria lanchonete sorveteria petisqueira marisqueira casa
oyster ostras floripa florianopolis sc em na no livraria livrarias loja lojas shopping mercado beach club pub
boteco bistro emporio galeria hotel pousada parrilla steakhouse churrascaria sushi gelateria acai sorvetes""".split())

STATUS_RE = [
    # o Maps escreve nas duas ordens: "Permanentemente fechado" (visto em 16/12/2026) e "Fechado permanentemente"
    ("fechado_permanente", re.compile(r"Fechado permanentemente|Permanentemente fechado|Permanently closed|Cerrado permanentemente", re.I)),
    ("fechado_temporario", re.compile(r"Fechado temporariamente|Temporariamente fechado|Temporarily closed|Cerrado temporalmente", re.I)),
    ("mudou", re.compile(r"Mudou-se|Mudou para um novo local|Moved to a new location", re.I)),
]

JS_FICHA = r"""() => {
  const q = s => document.querySelector(s);
  const h1 = q('h1.DUwDvf');
  const titulo = h1 ? h1.innerText.trim() : null;
  let main = null;
  document.querySelectorAll('div[role="main"]').forEach(m => { if (titulo && m.getAttribute('aria-label') === titulo) main = m; });
  if (!main) { const ms = document.querySelectorAll('div[role="main"]'); main = ms[ms.length - 1] || null; }
  const end = q('button[data-item-id="address"]');
  const cat = q('button.DkEaL');
  const f7 = q('div.F7nice');
  return { titulo, cabeca: main ? main.innerText.slice(0, 1400) : '',
    endereco: end ? (end.getAttribute('aria-label') || '').replace(/^Endereço:\s*/, '').trim() : null,
    categoria: cat ? cat.innerText.trim() : null, f7: f7 ? f7.innerText : '' };
}"""

JS_LISTA = r"""() => [...document.querySelectorAll('a.hfpxzc')].slice(0, 20).map(a => {
  const card = a.closest('div[jsaction]') || a.parentElement;
  return { nome: a.getAttribute('aria-label') || '', href: a.href, txt: card ? card.innerText.slice(0, 300) : '' };
})"""


def norm(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def limpa_nome(nome):
    # tira o parêntese e o que vem depois de travessão: "Rancho Açoriano (Coqueiros)" -> "Rancho Açoriano"
    n = re.sub(r"\(.*?\)", " ", nome)
    n = re.split(r"\s[–—-]\s", n)[0]
    return re.sub(r"\s+", " ", n).strip()


def tokens(s):
    return [t for t in norm(s).split() if t not in GENERICAS and len(t) > 1]


def nome_bate(app, maps):
    """Devolve (bate, score 0..1). Testa o nome limpo e também o que está entre parênteses
    ("Balneário Camboriú (Parque Unipraias)" bate com "Parque Unipraias")."""
    if not maps:
        return False, 0.0
    formas = [app] + re.findall(r"\((.*?)\)", app)
    res = [_nome_bate(f, maps) for f in formas]
    return any(b for b, _ in res), max(s for _, s in res)


def _nome_bate(app, maps):
    a, m = norm(limpa_nome(app)), norm(maps)
    ratio = difflib.SequenceMatcher(None, a, m).ratio()
    ta, tm = tokens(limpa_nome(app)), tokens(maps)
    if not ta:
        ta = a.split()
    if not tm:
        tm = m.split()
    comuns = 0
    for t in ta:
        if any(t == u or (len(t) > 3 and difflib.SequenceMatcher(None, t, u).ratio() >= 0.85) for u in tm):
            comuns += 1
    sobre = comuns / max(1, min(len(ta), len(tm)))
    score = max(ratio, sobre)
    return (sobre >= 0.5 and comuns >= 1) or ratio >= 0.75, score


def dist_m(a1, o1, a2, o2):
    if None in (a1, o1, a2, o2):
        return None
    r = 6371000
    p1, p2 = math.radians(a1), math.radians(a2)
    dp, dl = math.radians(a2 - a1), math.radians(o2 - o1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.asin(math.sqrt(h)))


def coords_da_url(url):
    m = re.search(r"!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)", url)
    if m:
        return float(m.group(1)), float(m.group(2))
    m = re.search(r"@(-?\d+\.\d+),(-?\d+\.\d+)", url)
    return (float(m.group(1)), float(m.group(2))) if m else (None, None)


def hex_da_url(url):
    m = re.search(r"!1s(0x[0-9a-f]+):(0x[0-9a-f]+)", url)
    return (m.group(1) + ":" + m.group(2), str(int(m.group(2), 16))) if m else (None, None)


def natural(item):
    return (item.get("cat") in NATURAIS) or (item.get("tipo") in NATURAIS)


def variantes(item):
    nome, cidade = item["nome"], item.get("cidade") or CIDADE_PADRAO
    bairro, endereco = item.get("bairro"), item.get("endereco")
    limpo = limpa_nome(nome)
    v = []
    # 1) como o app monta hoje (roteiros.js): nome, bairro, cidade, SC
    v.append(("app", f"{nome}, {bairro + ', ' if bairro else ''}{cidade}, SC"))
    pref = PREFIXO.get(item.get("cat")) or PREFIXO.get(item.get("tipo"))
    if pref and pref.lower() not in norm(nome):
        v.append(("prefixo", f"{pref} {limpo}, {bairro + ', ' if bairro else ''}{cidade}, SC"))
    if endereco:
        v.append(("endereco", f"{limpo}, {endereco}, {cidade}, SC"))
    if limpo != nome or bairro:
        v.append(("limpo", f"{limpo}, {cidade}, SC"))
    if item.get("lat") is not None:
        termo = f"{pref} {limpo}" if pref and pref.lower() not in norm(nome) else limpo
        v.append(("ancorado", (termo, item["lat"], item["lon"])))
    vistos, out = set(), []
    for k, t in v:
        chave = json.dumps(t, ensure_ascii=False)
        if chave not in vistos:
            vistos.add(chave)
            out.append((k, t))
    return out


class Bloqueado(Exception):
    pass


class Auditor:
    def __init__(self, page):
        self.page = page

    def checa_bloqueio(self):
        u = self.page.url
        if "/sorry/" in u:
            raise Bloqueado(u)
        if "consent.google" in u:
            for rot in ("Aceitar tudo", "Accept all", "Aceptar todo"):
                try:
                    self.page.get_by_role("button", name=rot).first.click(timeout=3000)
                    self.page.wait_for_timeout(1500)
                    return
                except Exception:
                    pass

    def abrir(self, url):
        self.page.goto(url, wait_until="domcontentloaded", timeout=35000)
        self.checa_bloqueio()
        try:
            try:
                self.page.wait_for_selector('h1.DUwDvf, div[role="feed"]', timeout=14000)
            except Exception:
                # página lenta: recarrega uma vez antes de desistir
                self.page.reload(wait_until="domcontentloaded", timeout=35000)
                self.page.wait_for_selector('h1.DUwDvf, div[role="feed"]', timeout=12000)
        except Exception:
            self.checa_bloqueio()
            txt = self.page.inner_text("body")[:3000] if self.page.query_selector("body") else ""
            if re.search(r"tráfego incomum|unusual traffic", txt, re.I):
                raise Bloqueado("trafego incomum")
            return "nada"
        self.page.wait_for_timeout(1200)
        if self.page.query_selector("h1.DUwDvf"):
            return "ficha"
        return "lista"

    @staticmethod
    def place_id(hexid):
        """O place_id 'ChIJ...' de estabelecimento é o par 0x<a>:0x<b> codificado (protobuf + base64url).
        Conferido contra o place_id que o Maps manda na resposta de busca (Ostradamus, 16/12/2026)."""
        if not hexid:
            return None
        a, b = (int(h, 16) for h in hexid.split(":"))
        bruto = b"\x0a\x12\x09" + struct.pack("<Q", a) + b"\x11" + struct.pack("<Q", b)
        return base64.urlsafe_b64encode(bruto).decode().rstrip("=")

    def ler_ficha(self):
        for _ in range(14):  # a URL vira /place/...!1s0x..:0x..!3d..!4d alguns segundos depois
            if "!1s0x" in self.page.url and "!3d" in self.page.url:
                break
            self.page.wait_for_timeout(600)
        d = self.page.evaluate(JS_FICHA)
        url = self.page.url
        d["url"] = url
        d["lat"], d["lon"] = coords_da_url(url)
        d["hex"], d["cid"] = hex_da_url(url)
        d["place_id"] = self.place_id(d["hex"])
        m = re.match(r"\s*(\d,\d)", d.get("f7") or "")
        d["nota"] = float(m.group(1).replace(",", ".")) if m else None
        m = re.search(r"\(([\d\.]+)\)", d.get("f7") or "")
        d["avaliacoes"] = int(m.group(1).replace(".", "")) if m else None
        # visão limitada = nota sem nº de avaliações (ver playbook)
        d["limitada"] = d["nota"] is not None and d["avaliacoes"] is None
        d["status"], d["status_texto"] = None, None
        cab = d.get("cabeca") or ""
        for k, rx in STATUS_RE:
            mm = rx.search(cab)
            if mm:
                d["status"] = k
                d["status_texto"] = mm.group(0)
                # data de reabertura, se o Maps mostrar
                rd = re.search(r"(Reabr\w+[^\n]{0,60}|Abre em [^\n]{0,40}|Reopen\w*[^\n]{0,60})", cab[mm.end():mm.end() + 400])
                if rd:
                    d["status_texto"] += " · " + rd.group(1).strip()
                break
        d.pop("cabeca", None)
        d.pop("f7", None)
        return d

    def candidatos_lista(self, item):
        cards = self.page.evaluate(JS_LISTA)
        out = []
        for c in cards:
            la, lo = coords_da_url(c["href"])
            dm = dist_m(item.get("lat"), item.get("lon"), la, lo)
            bate, sc = nome_bate(item["nome"], c["nome"])
            pena = 0 if dm is None else min(1.0, dm / 5000)
            out.append({"nome": c["nome"], "href": c["href"], "dist": dm, "bate": bate,
                        "score": sc - pena + (0.5 if bate else 0) + (0.3 if dm is not None and dm <= LIMITE_M else 0)})
        out.sort(key=lambda x: -x["score"])
        return out


def avaliar(item, f):
    """Classifica uma ficha lida para o item. Devolve (veredito, obs)."""
    nat = natural(item)
    bate, sc = nome_bate(item["nome"], f.get("titulo"))
    dm = dist_m(item.get("lat"), item.get("lon"), f.get("lat"), f.get("lon"))
    lim = LIMITE_NATURAL_M if nat else LIMITE_M
    obs = []
    # ficha fechada também vem sem botão de categoria: não confundir com localidade
    if not f.get("categoria") and not f.get("status"):
        # ficha sem categoria = localidade/bairro/via. O Maps muitas vezes não tem ficha da praia,
        # só o bairro de mesmo nome ("Praia da Daniela" abre "Daniela"); cidade-destino (Bombinhas) também.
        mesmo_nome = sorted(tokens(limpa_nome(item["nome"]))) == sorted(tokens(f.get("titulo") or ""))
        lim_loc = LIMITE_M if nat else LIMITE_NATURAL_M
        if mesmo_nome and dm is not None and dm <= lim_loc:
            return "ok", f"Maps não tem ficha própria; abre a localidade '{f.get('titulo')}' a {dm} m (preferir link por coordenadas)"
        if nat:
            return "divergente", f"abre uma localidade/via ('{f.get('titulo')}', {dm} m), não o ponto"
    if not bate:
        # mesmo lugar com outro nome (ex.: "Solidão" = "Praia do Rio das Pacas") a poucos metros
        if nat and dm is not None and dm <= 300:
            obs.append(f"no Maps se chama '{f.get('titulo')}' ({f.get('categoria')}), mesmo ponto ({dm} m)")
        elif dm is not None and dm <= 300 and set(tokens(item["nome"])) & set(tokens(f.get("titulo") or "")):
            obs.append(f"nome no Maps diferente ('{f.get('titulo')}'), mesmo ponto ({dm} m) e palavra em comum: conferir")
        else:
            # mesmo endereço com outro nome = outro negócio (ex.: a loja que ocupou o ponto de uma que fechou)
            return "divergente", f"nome não bate ('{f.get('titulo')}', {dm} m)"
    if dm is None:
        obs.append("sem coordenadas no app para comparar" if item.get("lat") is None else "ficha sem coordenadas na URL")
    elif dm > lim:
        return "divergente", f"'{f.get('titulo')}' a {dm} m das nossas coordenadas"
    elif dm > LIMITE_M:
        obs.append(f"a {dm} m (lugar extenso, tolerância {LIMITE_NATURAL_M} m)")
    st = f.get("status")
    if st and not nat:
        if st == "mudou":
            return "fechado_permanente", "; ".join(obs + [f"mudou de endereço: {f.get('status_texto')}"])
        return st, "; ".join(obs + [f.get("status_texto") or st])
    if st and nat:
        obs.append(f"Maps mostra status '{f.get('status_texto')}' (natural: não se aplica)")
    if f.get("limitada"):
        obs.append("visão limitada")
    return "ok", "; ".join(obs)


def url_busca(termo):
    if isinstance(termo, tuple):
        t, la, lo = termo
        return f"https://www.google.com/maps/search/{urllib.parse.quote(t)}/@{la},{lo},15z?hl=pt-BR"
    return f"https://www.google.com/maps/search/{urllib.parse.quote(termo)}?hl=pt-BR"


def auditar_item(aud, item):
    melhor, log = None, []
    app_ok = None
    # fechado vale 1: segue tentando as variantes, pode haver ficha ativa do mesmo lugar (ex.: mudou de endereço)
    ORDEM = {"ok": 0, "fechado_temporario": 1, "fechado_permanente": 1, "divergente": 2}
    fechados = []
    for k, termo in variantes(item):
        tipo = aud.abrir(url_busca(termo))
        fichas = []
        if tipo == "ficha":
            fichas.append(aud.ler_ficha())
        elif tipo == "lista":
            cands = aud.candidatos_lista(item)
            for c in cands[:2]:
                if not c["bate"] and (c["dist"] is None or c["dist"] > LIMITE_NATURAL_M):
                    continue
                pausa(0.8, 1.6)
                if aud.abrir(c["href"]) == "ficha":
                    fichas.append(aud.ler_ficha())
                    v, _ = avaliar(item, fichas[-1])
                    if v != "divergente":
                        break
        log.append(f"{k}:{tipo}")
        for f in fichas:
            v, obs = avaliar(item, f)
            if v.startswith("fechado") and f.get("cid") not in [x[1] for x in fechados]:
                fechados.append((f.get("titulo"), f.get("cid"), v))
            if k == "app" and app_ok is None:
                app_ok = v != "divergente"
            # localidade/nome diferente é aceitável, mas vale tentar as outras variantes por uma ficha própria
            fraco = v == "ok" and any(s in obs for s in ("localidade", "se chama", "conferir"))
            r = (v, obs, f, k, ORDEM[v] + (1 if fraco else 0))
            if melhor is None or r[4] < melhor[4]:
                melhor = r
        if k == "app" and app_ok is None:
            app_ok = False
        if melhor and melhor[4] == 0:
            break
        pausa(1.0, 2.2)
    base = {"id": item["id"], "nome_app": item["nome"], "tipo": item.get("tipo"), "cat": item.get("cat")}
    if not melhor:
        return {**base, "veredito": "nao_encontrado", "titulo_maps": None, "endereco_maps": None,
                "categoria_maps": None, "nota": None, "avaliacoes": None, "cid": None, "place_id": None,
                "lat_maps": None, "lon_maps": None, "dist_m": None, "consulta_app_ok": False,
                "obs": "nenhuma ficha (" + ", ".join(log) + ")"}
    v, obs, f, k, _ = melhor
    if v == "ok" and fechados:
        obs = "; ".join(x for x in [obs, "há também ficha FECHADA com nome parecido: " +
                                    ", ".join(f"{t} (cid {c}, {s})" for t, c, s in fechados)] if x)
    if v != "divergente" and k != "app":
        obs = "; ".join(x for x in [obs, f"a consulta do app não abre este lugar (achado pela variante '{k}')"] if x)
    return {**base, "veredito": v, "titulo_maps": f.get("titulo"), "endereco_maps": f.get("endereco"),
            "categoria_maps": f.get("categoria"), "nota": f.get("nota"), "avaliacoes": f.get("avaliacoes"),
            "cid": f.get("cid"), "place_id": f.get("place_id"), "lat_maps": f.get("lat"), "lon_maps": f.get("lon"),
            "dist_m": dist_m(item.get("lat"), item.get("lon"), f.get("lat"), f.get("lon")),
            "consulta_app_ok": bool(app_ok), "variante": k, "status_texto": f.get("status_texto"),
            "link_cid": f"https://www.google.com/maps?cid={f['cid']}" if f.get("cid") else None,
            "url_maps": f.get("url"), "obs": obs, "verificado_em": time.strftime("%Y-%m-%d")}


def pausa(a, b):
    time.sleep(random.uniform(a, b))


def salvar(caminho, dados):
    tmp = caminho + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(dados, fh, ensure_ascii=False, indent=1)
    os.replace(tmp, caminho)


def abrir_navegador(p):
    b = p.chromium.launch(headless=True, args=["--disable-blink-features=AutomationControlled"])
    ctx = b.new_context(locale="pt-BR", timezone_id="America/Sao_Paulo", user_agent=UA,
                        viewport={"width": 1300, "height": 900})
    return b, ctx.new_page()


def arg(nome, padrao=None):
    if nome in sys.argv:
        return sys.argv[sys.argv.index(nome) + 1]
    return padrao


def main():
    if sys.argv[1] == "--juntar":
        saida, partes = sys.argv[2], sys.argv[3:]
        tudo = {}
        for pth in partes:
            for r in json.load(open(pth, encoding="utf-8")):
                tudo[r["id"]] = r
        salvar(saida, list(tudo.values()))
        print("juntou", len(tudo))
        return
    if sys.argv[1] == "--testar-cid":
        dados = {r["id"]: r for r in json.load(open(sys.argv[2], encoding="utf-8"))}
        with sync_playwright() as p:
            b, page = abrir_navegador(p)
            aud = Auditor(page)
            for i in sys.argv[3].split(","):
                r = dados[i]
                for rot, url in (("cid", f"https://www.google.com/maps?cid={r['cid']}&hl=pt-BR"),
                                 ("place_id", f"https://www.google.com/maps/place/?q=place_id:{r['place_id']}&hl=pt-BR" if r.get("place_id") else None)):
                    if not url:
                        continue
                    tipo = aud.abrir(url)
                    f = aud.ler_ficha() if tipo == "ficha" else {}
                    print(json.dumps({"id": i, "via": rot, "esperado": r["titulo_maps"], "abriu": f.get("titulo"),
                                      "cid_abriu": f.get("cid"), "igual": f.get("titulo") == r["titulo_maps"]}, ensure_ascii=False))
                    pausa(1.5, 2.5)
            b.close()
        return

    entrada, saida = sys.argv[1], sys.argv[2]
    parte, total = int(arg("--parte", 0)), int(arg("--total", 1))
    ids = set(arg("--ids").split(",")) if arg("--ids") else None
    itens = json.load(open(entrada, encoding="utf-8"))
    if ids:
        itens = [x for x in itens if x["id"] in ids]
    itens = itens[parte::total]
    feitos = json.load(open(saida, encoding="utf-8")) if os.path.exists(saida) else []
    if "--refazer" in sys.argv and ids:
        feitos = [r for r in feitos if r["id"] not in ids]
    pront = {r["id"] for r in feitos}
    fila = [x for x in itens if x["id"] not in pront]
    print(f"parte {parte}/{total}: {len(fila)} a fazer, {len(pront)} já feitos", file=sys.stderr, flush=True)
    with sync_playwright() as p:
        b, page = abrir_navegador(p)
        aud = Auditor(page)
        for n, item in enumerate(fila, 1):
            try:
                r = auditar_item(aud, item)
            except Bloqueado as e:
                salvar(saida, feitos)
                print(f"BLOQUEADO pelo Google ({e}); salvo. Espere e rode de novo.", file=sys.stderr, flush=True)
                b.close()
                sys.exit(2)
            except Exception as e:
                print(f"erro em {item['id']}: {str(e)[:200]}", file=sys.stderr, flush=True)
                # reabre a página e segue; o item fica de fora para a retomada
                try:
                    page.close()
                except Exception:
                    pass
                page = b.contexts[0].new_page()
                aud = Auditor(page)
                continue
            feitos.append(r)
            salvar(saida, feitos)
            print(f"[{parte}] {n}/{len(fila)} {item['id']} -> {r['veredito']} | {r.get('titulo_maps')} | {r.get('dist_m')} m | {r.get('obs')}",
                  file=sys.stderr, flush=True)
            pausa(1.2, 2.6)
        b.close()


if __name__ == "__main__":
    main()
