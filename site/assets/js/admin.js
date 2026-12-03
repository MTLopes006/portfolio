/* Admin do portfólio: edita textos e troca imagens dos JSON de conteúdo e do ui.js, e salva
   direto no GitHub (um commit por publicação). A Vercel publica a branch main sozinha. */
(() => {
  const REPO = "MTLopes006/portfolio";
  const API = `https://api.github.com/repos/${REPO}`;
  const FILES = {
    profile: "site/content/profile.json",
    about: "site/content/about.json",
    photo: "site/content/photography.json",
    projects: "site/content/projects.json",
    ui: "site/assets/js/ui.js",
  };

  // campos técnicos que não aparecem no admin (estrutura, proporções, recortes)
  const HIDE = new Set(["slug", "type", "ratio", "coverRatio", "w", "h", "cols", "size", "layout", "dir", "off", "focus", "category", "showcase", "id", "badgeId", "scale", "pos"]);
  const IMG_KEYS = new Set(["img", "src", "hover", "cover", "thumb", "photo", "image", "logo"]);
  const LABELS = {
    hero: "Banner do topo (fotos horizontais)", title: "Título", client: "Cliente", role: "Função", tags: "Disciplinas", year: "Ano", summary: "Resumo",
    cover: "Capa", thumb: "Miniatura (4:3)", blocks: "Conteúdo da página", text: "Texto", caption: "Legenda",
    img: "Imagem", hover: "Imagem colorida (hover)", images: "Imagens", items: "Itens", desktop: "Desktop",
    mobile: "Mobile", frames: "Quadros", band: "Banda", kind: "Tipo", venue: "Local", date: "Data",
    desc: "Descrição", photos: "Fotos", src: "Foto", intro: "Abertura", label: "Rótulo", name: "Nome",
    heading: "Título", lead: "Chamada", quote: "Frase", author: "Autor", showcaseImgs: "Imagens no destaque da home (2:1)",
    tone: "Cor do projeto", accent: "Cor de destaque", bio: "Bio", lists: "Listas", experience: "Experiência",
    education: "Formação", research: "Pesquisa", timeline: "Trajetória", offclock: "Fora do trabalho",
    process: "Como trabalho", gear: "Equipamento", firstName: "Primeiro nome", lastName: "Sobrenome",
    email: "E-mail", whatsapp: "Link do WhatsApp", whatsappLabel: "WhatsApp (texto)", instagram: "Instagram",
    linkedin: "LinkedIn", linkedinLabel: "LinkedIn (texto)", location: "Cidade", available: "Disponibilidade",
    clients: "Clientes", colors: "Cores", hex: "Cor",
    credit: "Crédito", value: "Valor", sub: "Subtítulo", period: "Período", place: "Lugar", note: "Nota",
  };
  const BLOCKS = {
    lead: "Abertura", chapter: "Seção", text: "Texto", full: "Imagem inteira", split: "Imagem e texto",
    rows: "Linhas de imagens", columns: "Colagem", ads: "Banners animados", pair: "Duas imagens",
    trio: "Três imagens", deck: "Carrossel de Instagram", pan: "Faixa em loop", pairs: "Destaques em duas linhas",
    gallery: "Galeria", swap: "Capas P&B / cor", scatter: "Cartões espalhados", assets: "Recortes",
    palette: "Paleta", type: "Tipografia", typeset: "Tipografia", quote: "Frase", specs: "Ficha técnica",
  };

  const $ = (s, r = document) => r.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === "class") e.className = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k in e && typeof v !== "string") e[k] = v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    kids.flat(Infinity).forEach((c) => c != null && c !== false && e.append(c));
    return e;
  };
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* sem armazenamento */ } },
  };
  const tx = (v) => (v && typeof v === "object" ? v.pt || v.en || "" : v || "");

  let token = "", branch = "main", local = false, current = "profile";
  const data = {}, raw = {}, sha = {};
  const dirty = new Set(), touched = new Set(), uploads = new Map(), uiEdits = new Map();

  /* ---------- GitHub ---------- */
  async function gh(path, opts = {}) {
    const r = await fetch(API + path, {
      ...opts,
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(opts.body ? { "Content-Type": "application/json" } : {}) },
    });
    if (!r.ok) {
      let m = ""; try { m = (await r.json()).message; } catch { /* sem corpo */ }
      throw new Error(r.status === 401 ? "token inválido ou expirado" : r.status === 403 || r.status === 404 ? `sem permissão (${m || r.status})` : `${r.status} ${m}`);
    }
    return r.status === 204 ? null : r.json();
  }
  const b64ToText = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
  async function readFile(p) {
    if (local) {
      const r = await fetch(p.replace(/^site\//, ""), { cache: "reload" });
      if (!r.ok) throw new Error(`não achei ${p}`);
      return { text: await r.text(), sha: "local" };
    }
    const meta = await gh(`/contents/${p}?ref=${encodeURIComponent(branch)}`);
    const blob = await gh(`/git/blobs/${meta.sha}`);
    return { text: b64ToText(blob.content), sha: meta.sha };
  }
  // imagens do site: no modo GitHub vêm da própria branch, para bater com o que está sendo editado
  const srcOf = (p) => {
    if (!p) return "";
    const u = uploads.get(`site/${p}`);
    if (u) return u.url;
    return local ? p : `https://raw.githubusercontent.com/${REPO}/${encodeURIComponent(branch)}/site/${p}`;
  };

  /* ---------- ui.js ---------- */
  const parseUI = (txt) => { const w = {}; new Function("window", txt)(w); return w.UI; };
  function applyUI(txt) {
    for (const [id, val] of uiEdits) {
      const [lang, key] = id.split("\u0000");
      const start = txt.indexOf(`\n  ${lang}: {`);
      if (start < 0) throw new Error(`ui.js: bloco ${lang} não encontrado`);
      const next = txt.indexOf("\n  },", start);
      const at = txt.indexOf(`${JSON.stringify(key)}: "`, start);
      if (at < 0 || (next > 0 && at > next)) throw new Error(`ui.js: texto ${key} (${lang}) não encontrado`);
      const q = at + JSON.stringify(key).length + 2;
      let e = q + 1;
      while (e < txt.length && txt[e] !== '"') e += txt[e] === "\\" ? 2 : 1;
      txt = txt.slice(0, q) + JSON.stringify(val) + txt.slice(e + 1);
    }
    parseUI(txt); // confere que o arquivo continua válido
    return txt;
  }

  /* ---------- carregar ---------- */
  async function loadAll() {
    say("Carregando o conteúdo…");
    for (const [k, p] of Object.entries(FILES)) {
      const f = await readFile(p);
      raw[k] = f.text; sha[k] = f.sha;
      data[k] = k === "ui" ? parseUI(f.text) : JSON.parse(f.text);
    }
    dirty.clear(); touched.clear(); uiEdits.clear();
    uploads.forEach((u) => URL.revokeObjectURL(u.url)); uploads.clear();
    renderApp();
    say("");
  }

  function screens() {
    const L = [
      { id: "profile", group: "Geral", name: "Perfil, home e contato", file: "profile", get: () => data.profile, view: "design.html" },
      { id: "about", group: "Geral", name: "Sobre", file: "about", get: () => data.about, view: "sobre.html" },
      { id: "ui", group: "Geral", name: "Textos da interface", file: "ui", view: "index.html" },
    ];
    (data.projects?.projects || []).forEach((p, i) => L.push({ id: `p:${p.slug || i}`, group: "Projetos de design", name: tx(p.title) || p.slug, file: "projects", get: () => data.projects.projects[i], view: `projeto.html?p=${encodeURIComponent(p.slug)}` }));
    L.push({ id: "photo", group: "Fotografia", name: "Página de fotografia", file: "photo", get: () => data.photo, omit: ["series"], view: "fotografia.html" });
    (data.photo?.series || []).forEach((s, i) => L.push({ id: `s:${s.slug || i}`, group: "Fotografia", name: s.band || s.slug, file: "photo", get: () => data.photo.series[i], view: `foto.html?s=${encodeURIComponent(s.slug)}` }));
    return L;
  }

  /* ---------- telas ---------- */
  function renderLogin(msg = "", err = false) {
    const saved = store.get("ml-admin-token") || "";
    const inp = h("input", { type: "password", placeholder: "github_pat_…", value: saved, autocomplete: "off", "aria-label": "Token do GitHub" });
    const br = h("input", { type: "text", value: store.get("ml-admin-branch") || "main", "aria-label": "Branch" });
    const m = h("p", { class: `msg${err ? " err" : ""}` }, msg);
    const go = async (e) => {
      e.preventDefault();
      token = inp.value.trim(); branch = br.value.trim() || "main"; local = false;
      if (!token) { m.textContent = "Cole o token para entrar."; m.className = "msg err"; return; }
      m.textContent = "Conferindo o token…"; m.className = "msg";
      try {
        const repo = await gh("");
        if (!repo.permissions?.push) throw new Error("esse token não tem permissão de escrita no repositório");
        await gh(`/branches/${encodeURIComponent(branch)}`);
        store.set("ml-admin-token", token); store.set("ml-admin-branch", branch);
        await loadAll();
      } catch (er) { m.textContent = `Não deu para entrar: ${er.message}.`; m.className = "msg err"; }
    };
    $("#app").replaceChildren(h("div", { class: "login" },
      h("h1", {}, "Admin"),
      h("p", {}, "Aqui você troca as imagens dos espaços que já existem e edita os textos de todas as telas. Ao publicar, as mudanças vão para o GitHub e o site se atualiza em cerca de 1 minuto."),
      h("p", {}, "Para salvar, o admin precisa de um token do GitHub. Ele fica guardado só neste navegador:"),
      h("ol", {},
        h("li", {}, "Abra ", h("a", { href: "https://github.com/settings/personal-access-tokens/new", target: "_blank", rel: "noopener" }, "github.com/settings/personal-access-tokens/new"), " (com a conta MTLopes006)."),
        h("li", {}, "Em Repository access, escolha Only select repositories e marque portfolio."),
        h("li", {}, "Em Permissions › Repository permissions, deixe Contents como Read and write."),
        h("li", {}, "Gere o token e cole abaixo.")),
      h("form", { onsubmit: go },
        h("label", { class: "lang" }, h("span", {}, "TOKEN"), inp),
        h("label", { class: "lang" }, h("span", {}, "BRANCH (main é o site no ar)"), br),
        h("div", { class: "row" },
          h("button", { class: "btn primary", type: "submit" }, "Entrar"),
          h("button", { class: "btn", type: "button", onclick: async () => { local = true; try { await loadAll(); } catch (er) { m.textContent = er.message; m.className = "msg err"; } } }, "Só testar, sem salvar")),
        m)));
  }

  function renderApp() {
    const pub = h("button", { class: "btn primary", id: "pub", onclick: publish }, "Publicar");
    $("#app").replaceChildren(
      h("div", { class: "top" },
        h("span", { class: "brand" }, "Admin"),
        h("span", { class: "fname" }, local ? "modo teste: nada é salvo" : `branch ${branch}`),
        h("button", { class: "btn", onclick: () => { if (!dirty.size || confirm("Descartar todas as alterações ainda não publicadas?")) loadAll().catch((e) => say(e.message, "err")); } }, "Descartar"),
        pub,
        h("button", { class: "btn", onclick: () => { if (dirty.size && !confirm("Há alterações não publicadas. Sair mesmo assim?")) return; store.set("ml-admin-token", null); token = ""; dirty.clear(); renderLogin(); } }, "Sair"),
        h("p", { class: "msg", id: "msg" })),
      h("div", { class: "layout" }, h("nav", { class: "side", id: "side" }), h("main", { class: "ed", id: "ed" })));
    buildNav(); open(current); count();
  }

  function buildNav() {
    const side = $("#side"); if (!side) return;
    const L = screens();
    const sel = h("select", { "aria-label": "Tela", onchange: (e) => open(e.target.value) });
    const kids = []; let g = "";
    const groups = {};
    L.forEach((s) => {
      if (s.group !== g) { g = s.group; kids.push(h("h3", {}, g)); groups[g] = h("optgroup", { label: g }); sel.append(groups[g]); }
      kids.push(h("button", { type: "button", "data-id": s.id, class: [s.id === current ? "on" : "", touched.has(s.id) ? "mod" : ""].join(" "), onclick: () => open(s.id) }, s.name));
      groups[g].append(h("option", { value: s.id, selected: s.id === current }, s.name));
    });
    side.replaceChildren(sel, ...kids);
  }

  function open(id) {
    const L = screens();
    const sc = L.find((x) => x.id === id) || L[0];
    current = sc.id;
    document.querySelectorAll("#side button").forEach((b) => b.classList.toggle("on", b.dataset.id === current));
    const sel = $("#side select"); if (sel) sel.value = current;
    const ed = $("#ed"); ed.replaceChildren();
    ed.append(h("header", { class: "ed-head" }, h("h1", {}, sc.name), h("a", { href: sc.view, target: "_blank", rel: "noopener", class: "btn" }, "Ver a página")));
    if (sc.file === "ui") { renderUI(ed, sc); scrollTo(0, 0); return; }
    ed.append(h("p", { class: "hint" }, "Clique numa imagem para trocar. Os textos têm português e inglês; se o inglês ficar vazio, o site mostra o português."));
    const obj = sc.get();
    const all = h("div", { class: "fields" });
    ed.append(h("div", { class: "tools" },
      h("button", { class: "btn", onclick: () => all.querySelectorAll("details").forEach((d) => (d.open = true)) }, "Abrir tudo"),
      h("button", { class: "btn", onclick: () => all.querySelectorAll("details").forEach((d) => (d.open = false)) }, "Fechar tudo")));
    const ctx = { file: sc.file, screen: sc };
    Object.keys(obj).forEach((k) => { if (!sc.omit?.includes(k)) { const n = field(obj, k, ctx, 0); if (n) all.append(n); } });
    ed.append(all);
    scrollTo(0, 0);
  }

  /* ---------- campos ---------- */
  const isImg = (v, k) => typeof v === "string" && (/\.(jpe?g|png|webp|gif|avif|svg)$/i.test(v.trim()) || (v === "" && IMG_KEYS.has(k)));
  const isBi = (v) => v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every((k) => k === "pt" || k === "en") && Object.values(v).every((x) => typeof x === "string");
  const isColor = (v) => typeof v === "string" && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v);
  const labelOf = (k) => (typeof k === "number" ? String(k + 1) : LABELS[k] || k);
  const hasImg = (o) => o && typeof o === "object" && Object.entries(o).some(([k, v]) => isImg(v, k) || (v && typeof v === "object" && !Array.isArray(v) && Object.entries(v).some(([kk, vv]) => isImg(vv, kk))));

  function touch(ctx) {
    dirty.add(ctx.file); touched.add(ctx.screen.id);
    $(`#side button[data-id="${CSS.escape(ctx.screen.id)}"]`)?.classList.add("mod");
    count();
  }
  function count() {
    const b = $("#pub"); if (!b) return;
    const n = touched.size;
    b.disabled = !n; b.textContent = n ? `Publicar (${n} ${n > 1 ? "telas" : "tela"})` : "Publicar";
  }
  function say(t, kind = "") { const m = $("#msg"); if (m) { m.textContent = t; m.className = `msg ${kind}`; } }

  function area(value, onInput, attrs = {}) {
    const t = h("textarea", { rows: 1, ...attrs });
    t.value = value;
    const fit = () => { t.style.height = "auto"; t.style.height = `${t.scrollHeight + 2}px`; };
    t.addEventListener("input", () => { onInput(t.value); fit(); });
    requestAnimationFrame(fit);
    return t;
  }
  const row = (label, ...el) => h("div", { class: "f" }, h("div", { class: "k" }, label), h("div", {}, ...el));

  function field(parent, key, ctx, depth) {
    const v = parent[key];
    if (typeof key === "string" && HIDE.has(key)) return null;
    if (v == null || typeof v === "number" || typeof v === "boolean") return null;
    const label = labelOf(key);
    if (isImg(v, key)) { const s = imgSlot(parent, key, ctx, label); return depth ? s : h("div", { class: "f top-slot" }, h("div", { class: "k" }, label), s); }
    if (isColor(v)) return row(label, colorInput(parent, key, ctx));
    if (typeof v === "string") return row(label, area(v, (x) => { parent[key] = x; touch(ctx); }));
    if (isBi(v)) return row(label, h("div", { class: "bi" }, ["pt", "en"].map((l) => h("label", { class: "lang" }, h("span", {}, l.toUpperCase()), area(v[l] ?? "", (x) => { v[l] = x; touch(ctx); })))));
    if (Array.isArray(v)) return arrayField(v, key, ctx, depth, label);
    return objectGroup(v, ctx, depth, label, "");
  }

  function colorInput(parent, key, ctx) {
    const txt = h("input", { type: "text", value: parent[key], spellcheck: false });
    const pick = h("input", { type: "color", value: parent[key].length === 4 ? `#${parent[key].slice(1).replace(/./g, "$&$&")}` : parent[key] });
    pick.addEventListener("input", () => { txt.value = pick.value.toUpperCase(); parent[key] = txt.value; touch(ctx); });
    txt.addEventListener("input", () => { if (isColor(txt.value)) { parent[key] = txt.value; pick.value = txt.value.length === 4 ? `#${txt.value.slice(1).replace(/./g, "$&$&")}` : txt.value; touch(ctx); } });
    return h("div", { class: "color" }, pick, txt);
  }

  function arrayField(arr, key, ctx, depth, label) {
    if (!arr.length) return null;
    // lista de palavras (disciplinas etc.)
    if (arr.every((x) => typeof x === "string" && !isImg(x, key))) {
      return row(label, h("div", { class: "tags" }, arr.map((x, i) => { const inp = h("input", { type: "text", value: x }); inp.addEventListener("input", () => { arr[i] = inp.value; touch(ctx); }); return inp; })));
    }
    // imagens soltas (quadros de um banner etc.)
    if (arr.every((x) => typeof x === "string")) {
      return row(label, h("div", { class: "cards" }, arr.map((x, i) => h("div", { class: "card" }, imgSlot(arr, i, ctx, `${i + 1}`)))));
    }
    // itens com imagem viram cartões lado a lado
    if (arr.every((x) => x && typeof x === "object" && !Array.isArray(x) && hasImg(x) && !Object.values(x).some((y) => Array.isArray(y) && y.length))) {
      const cards = arr.map((x, i) => {
        const kids = Object.keys(x).map((k) => field(x, k, ctx, depth + 1)).filter(Boolean);
        return kids.length ? h("div", { class: "card" }, kids) : null;
      }).filter(Boolean);
      return cards.length ? h("div", {}, h("div", { class: "grp-title" }, label), h("div", { class: "cards" }, cards)) : null;
    }
    // blocos da página e outras listas
    const kids = arr.map((x, i) => {
      if (x && typeof x === "object" && !Array.isArray(x) && !isBi(x)) {
        const name = key === "blocks" ? `${i + 1} · ${BLOCKS[x.type] || x.type || "Bloco"}` : `${i + 1}`;
        const snip = tx(x.title) || tx(x.heading) || tx(x.text) || tx(x.caption) || tx(x.name) || tx(x.label) || "";
        return objectGroup(x, ctx, depth + 1, name, snip);
      }
      return field(arr, i, ctx, depth + 1);
    }).filter(Boolean);
    if (!kids.length) return null;
    return depth === 0 ? h("div", {}, h("h2", { class: "grp-title" }, label), kids) : h("details", { class: "g" }, h("summary", {}, h("b", {}, label)), h("div", { class: "body" }, kids));
  }

  function objectGroup(obj, ctx, depth, label, snip) {
    const kids = Object.keys(obj).map((k) => field(obj, k, ctx, depth + 1)).filter(Boolean);
    if (!kids.length) return null;
    return h("details", { class: "g", open: depth === 0 }, h("summary", {}, h("b", {}, label), snip ? h("small", {}, String(snip).replace(/<[^>]+>/g, "").slice(0, 90)) : null), h("div", { class: "body" }, kids));
  }

  /* ---------- imagens ---------- */
  function imgSlot(parent, key, ctx, label) {
    const cur = parent[key] || "";
    const im = h("img", { src: srcOf(cur), alt: "", loading: "lazy" });
    const name = h("span", { class: "fname", title: cur }, cur ? cur.split("/").pop() : "vazio");
    const inp = h("input", { type: "file", accept: "image/*", hidden: true });
    const slot = h("div", { class: "slot" },
      h("button", { type: "button", class: "thumb", title: "Trocar imagem", onclick: () => inp.click() }, im),
      h("div", { class: "slot-meta" }, h("b", {}, label), name, h("button", { type: "button", class: "btn-s", onclick: () => inp.click() }, "Trocar imagem")),
      inp);
    inp.addEventListener("change", async () => {
      const f = inp.files[0]; inp.value = "";
      if (!f) return;
      slot.classList.add("busy");
      try {
        const r = await prepImage(f, parent[key] || "");
        uploads.set(`site/${r.path}`, r);
        parent[key] = r.path;
        // a proporção acompanha a imagem nova, para ela aparecer inteira no site
        const ratio = `${r.w}/${r.h}`;
        if (typeof key === "string" && `${key}Ratio` in parent) parent[`${key}Ratio`] = ratio;
        else if ((key === "img" || key === "src") && "ratio" in parent) parent.ratio = ratio;
        im.src = r.url; name.textContent = `${r.path.split("/").pop()} (nova)`; slot.classList.add("new");
        touch(ctx);
      } catch (e) { alert(`Não consegui usar essa imagem: ${e.message}`); }
      slot.classList.remove("busy");
    });
    return slot;
  }

  const slugify = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "imagem";
  const blobToB64 = (b) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(",")[1]); fr.onerror = () => rej(fr.error); fr.readAsDataURL(b); });
  const loadImg = (url) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("formato não suportado")); i.src = url; });

  // reduz para no máximo 2400 px; com transparência vira WebP, sem transparência vira JPG
  async function prepImage(file, oldPath) {
    const dir = oldPath.includes("/") ? oldPath.slice(0, oldPath.lastIndexOf("/") + 1) : "assets/img/uploads/";
    const base = `${slugify(file.name.replace(/\.[^.]+$/, ""))}-${Date.now().toString(36).slice(-5)}`;
    const url0 = URL.createObjectURL(file);
    const img = await loadImg(url0);
    const w0 = img.naturalWidth || 1200, h0 = img.naturalHeight || 800;
    if (/svg|gif/.test(file.type)) {
      return { path: `${dir}${base}.${file.type.includes("svg") ? "svg" : "gif"}`, b64: await blobToB64(file), url: url0, w: w0, h: h0 };
    }
    const k = Math.min(1, 2400 / Math.max(w0, h0));
    const w = Math.round(w0 * k), hh = Math.round(h0 * k);
    const c = h("canvas", { width: w, height: hh });
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0, w, hh);
    let alpha = false;
    if (/png|webp|avif/.test(file.type)) {
      const s = h("canvas", { width: 96, height: 96 }), sg = s.getContext("2d");
      sg.drawImage(img, 0, 0, 96, 96);
      const d = sg.getImageData(0, 0, 96, 96).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { alpha = true; break; }
    }
    const type = alpha ? "image/webp" : "image/jpeg";
    const blob = await new Promise((res) => c.toBlob(res, type, alpha ? 0.9 : 0.85));
    if (!blob) throw new Error("não consegui converter a imagem");
    URL.revokeObjectURL(url0);
    return { path: `${dir}${base}.${alpha ? "webp" : "jpg"}`, b64: await blobToB64(blob), url: URL.createObjectURL(blob), w, h: hh };
  }

  /* ---------- textos da interface (ui.js) ---------- */
  function renderUI(ed, sc) {
    const ctx = { file: "ui", screen: sc };
    const U = data.ui, keys = [...new Set([...Object.keys(U.pt || {}), ...Object.keys(U.en || {})])];
    const q = h("input", { type: "text", placeholder: "Filtrar por palavra…", "aria-label": "Filtrar" });
    const list = h("div", {});
    const rows = keys.map((k) => {
      const cell = (lang) => h("label", { class: "lang" }, h("span", {}, lang.toUpperCase()), area(U[lang]?.[k] ?? "", (x) => { U[lang][k] = x; uiEdits.set(`${lang}\u0000${k}`, x); touch(ctx); }));
      const r = h("div", { class: "ui-row" }, h("code", {}, k), cell("pt"), cell("en"));
      r._t = `${k} ${U.pt?.[k] || ""} ${U.en?.[k] || ""}`.toLowerCase();
      return r;
    });
    q.addEventListener("input", () => { const s = q.value.toLowerCase().trim(); rows.forEach((r) => (r.hidden = !!s && !r._t.includes(s))); });
    list.append(...rows);
    ed.append(h("p", { class: "hint" }, "Menus, botões, rótulos e as frases do seletor. Textos que aparecem em mais de uma página ficam aqui."), h("div", { class: "tools" }, q), list);
  }

  /* ---------- publicar ---------- */
  async function publish() {
    if (!touched.size) return;
    const b = $("#pub"); b.disabled = true;
    try {
      const files = [...dirty].map((k) => ({ path: FILES[k], text: k === "ui" ? applyUI(raw.ui) : `${JSON.stringify(data[k], null, 2)}\n` }));
      const allText = files.map((f) => f.text).join("\n");
      const imgs = [...uploads].filter(([p]) => allText.includes(p.replace(/^site\//, "")));
      const names = screens().filter((s) => touched.has(s.id)).map((s) => s.name);
      const message = `Admin: ${names.join(", ")}`.slice(0, 200);
      if (local) {
        say("");
        $("#ed").prepend(h("div", { class: "dry" }, `Modo teste: nada foi salvo. Publicar enviaria:\n${files.map((f) => `• ${f.path}`).join("\n")}${imgs.length ? `\n${imgs.map(([p]) => `• ${p} (imagem nova)`).join("\n")}` : ""}\nMensagem: ${message}`));
        b.disabled = false; scrollTo(0, 0); return;
      }
      say("Publicando…");
      for (const k of dirty) {
        const m = await gh(`/contents/${FILES[k]}?ref=${encodeURIComponent(branch)}`);
        if (m.sha !== sha[k]) throw new Error(`${FILES[k]} foi alterado no GitHub depois que você abriu o admin. Copie o que mudou, clique em Descartar e refaça`);
      }
      const ref = await gh(`/git/ref/heads/${encodeURIComponent(branch)}`);
      const head = await gh(`/git/commits/${ref.object.sha}`);
      const tree = [];
      for (const [path, u] of imgs) {
        say(`Enviando ${path.split("/").pop()}…`);
        const blob = await gh("/git/blobs", { method: "POST", body: JSON.stringify({ content: u.b64, encoding: "base64" }) });
        tree.push({ path, mode: "100644", type: "blob", sha: blob.sha });
      }
      files.forEach((f) => tree.push({ path: f.path, mode: "100644", type: "blob", content: f.text }));
      const t = await gh("/git/trees", { method: "POST", body: JSON.stringify({ base_tree: head.tree.sha, tree }) });
      const c = await gh("/git/commits", { method: "POST", body: JSON.stringify({ message, tree: t.sha, parents: [ref.object.sha] }) });
      await gh(`/git/refs/heads/${encodeURIComponent(branch)}`, { method: "PATCH", body: JSON.stringify({ sha: c.sha }) });
      await loadAll();
      say(branch === "main" ? "Publicado. O site se atualiza em cerca de 1 minuto." : `Salvo na branch ${branch}.`, "ok");
    } catch (e) {
      say(`Não publicou: ${e.message}.`, "err");
      b.disabled = false;
    }
  }

  addEventListener("beforeunload", (e) => { if (touched.size) { e.preventDefault(); e.returnValue = ""; } });

  // entra direto se já houver um token salvo neste navegador
  const saved = store.get("ml-admin-token");
  if (saved) {
    token = saved; branch = store.get("ml-admin-branch") || "main";
    $("#app").append(h("p", { class: "login" }, "Carregando…"));
    gh("").then((r) => { if (!r.permissions?.push) throw new Error("sem permissão de escrita"); return loadAll(); })
      .catch((e) => renderLogin(`Entre de novo: ${e.message}.`, true));
  } else renderLogin();
})();
