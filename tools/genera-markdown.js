#!/usr/bin/env node
/* Versioni Markdown del sito per gli assistenti AI (ChatGPT, Claude, Perplexity, Gemini…).

   A partire dalle pagine HTML in public/ scrive:
     public/index.md, catalogo.md, chi-siamo.md, privacy.md, cookie.md  — il contenuto di ogni pagina, senza menu e grafica
     public/llms.txt       — la guida al sito per gli LLM (formato https://llmstxt.org/)
     public/llms-full.txt  — tutto il sito in un solo file
     public/sitemap.md     — l'elenco delle pagine con il loro file Markdown

   Gira a ogni deploy (netlify.toml) dopo tools/prerender-catalogo.js, quindi il Markdown
   è sempre uguale alle pagine pubblicate: non va modificato a mano.
       node tools/genera-markdown.js
   Nessuna dipendenza: basta Node. */
"use strict";
var fs = require("fs");
var path = require("path");

var PUB = path.join(__dirname, "..", "public");
var SITE = "https://mgintegration.it";

/* Pagine pubblicate e indicizzabili. grazie.html e 404.html sono noindex e restano fuori. */
var PAGES = [
  { file: "index.html", url: "/", md: "/index.md", title: "MG Integration – Agenti AI e automazioni per piccole imprese",
    purpose: "Chi siamo in breve, pacchetti e prezzi (Standard, Pro, Premium, Formazione e set up), cosa include il canone, garanzia, disdetta, valori, recensioni e contatti." },
  { file: "catalogo.html", url: "/catalogo", md: "/catalogo.md", title: "Catalogo agenti AI",
    purpose: "Tutti gli agenti AI divisi per area (Finanza, Clienti, Vendite, Persone, Operazioni, Burocrazia, Solo Premium): problema che risolvono, cosa fanno, ore risparmiate al mese con la stima, cosa serve per partire." },
  { file: "chi-siamo.html", url: "/chi-siamo", md: "/chi-siamo.md", title: "Chi siamo",
    purpose: "La storia di MG Integration e le fondatrici Giulia Bellomo (area tecnica) e Micaela Mentasti (marketing e brand)." },
  { file: "privacy.html", url: "/privacy", md: "/privacy.md", title: "Privacy policy",
    purpose: "Titolare del trattamento, quali dati personali raccogliamo, perché, per quanto tempo, con chi li condividiamo e i diritti GDPR." },
  { file: "cookie.html", url: "/cookie", md: "/cookie.md", title: "Cookie policy",
    purpose: "Il sito non usa cookie né strumenti di tracciamento." }
];
var MD_OF = {};
PAGES.forEach(function (p) { MD_OF[p.url] = p.md; MD_OF[p.url.replace(/^\/$/, "/index.html")] = p.md; MD_OF[p.file.replace(/^/, "/")] = p.md; });

/* ---------- Mini parser HTML (le pagine del sito sono HTML pulito, scritto a mano) ---------- */
var VOID = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
var RAW = { script: 1, style: 1 };
var decode = function (s) {
  return s.replace(/&nbsp;/g, "\u00a0").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); });
};
var parseAttrs = function (s) {
  var a = {}, re = /([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g, m;
  while ((m = re.exec(s))) a[m[1].toLowerCase()] = decode(m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : "");
  return a;
};
var parse = function (html) {
  var root = { tag: "#root", attrs: {}, children: [] }, stack = [root], i = 0, m;
  var re = /<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/([a-zA-Z0-9]+)\s*>|<([a-zA-Z0-9]+)((?:\s+[^>]*?)?)\s*(\/?)>/g;
  var top = function () { return stack[stack.length - 1]; };
  while ((m = re.exec(html))) {
    if (m.index > i) top().children.push({ text: decode(html.slice(i, m.index)) });
    i = re.lastIndex;
    if (m[1]) { // chiusura
      var t = m[1].toLowerCase();
      for (var k = stack.length - 1; k > 0; k--) if (stack[k].tag === t) { stack.length = k; break; }
    } else if (m[2]) {
      var node = { tag: m[2].toLowerCase(), attrs: parseAttrs(m[3] || ""), children: [] };
      top().children.push(node);
      if (RAW[node.tag]) {
        var end = html.indexOf("</" + node.tag, i);
        i = re.lastIndex = end < 0 ? html.length : html.indexOf(">", end) + 1;
      } else if (!VOID[node.tag] && !m[4]) stack.push(node);
    }
  }
  if (i < html.length) top().children.push({ text: decode(html.slice(i)) });
  return root;
};
var find = function (n, test) {
  if (n.tag && test(n)) return n;
  for (var i = 0; n.children && i < n.children.length; i++) { var r = find(n.children[i], test); if (r) return r; }
  return null;
};
var cls = function (n, c) { return (" " + (n.attrs["class"] || "") + " ").indexOf(" " + c + " ") > -1; };

/* ---------- Da HTML a Markdown ---------- */
var SKIP_TAGS = { script: 1, style: 1, svg: 1, noscript: 1, form: 1, button: 1, select: 1, input: 1, textarea: 1, nav: 1, img: 1, template: 1, iframe: 1 };
/* menu, pulsanti, etichette decorative e contatori: utili a chi guarda la pagina, rumore per chi la legge come testo */
var SKIP_CLASS = ["sortbar", "areabar", "crumb", "skip", "save-go", "door-glow", "slogan-arr", "bot", "still-btn",
  "cta", "ghost", "pack-btn", "navcta", "chip", "calc-cta", "eyebrow", "ex-tag", "wa-tag", "tp-go", "tp-stars", "wa-time"];
var BLOCK = { p: 1, div: 1, section: 1, article: 1, header: 1, footer: 1, main: 1, aside: 1, ul: 1, ol: 1, li: 1, table: 1, h1: 1, h2: 1, h3: 1, h4: 1, h5: 1, h6: 1, details: 1, summary: 1, blockquote: 1, dl: 1, dt: 1, dd: 1, figure: 1, figcaption: 1 };

var absUrl = function (href) {
  if (/^(mailto:|tel:)/.test(href)) return href;
  if (/^https?:/.test(href)) return href;
  if (href.charAt(0) === "#") return null;
  var u = href.replace(/^\.?\//, "/");
  if (u.charAt(0) !== "/") u = "/" + u;
  var pathOnly = u.split(/[?#]/)[0], hash = (u.match(/#.*$/) || [""])[0];
  if (MD_OF[pathOnly]) return SITE + MD_OF[pathOnly]; // nei file Markdown le ancore della pagina HTML non esistono
  return SITE + u;
};

var inline = function (n) {
  if (n.text !== undefined) return n.text.replace(/\s+/g, " ");
  if (skip(n)) return "";
  if (n.tag === "br") return "  \n";
  if (n.attrs.role === "img" && n.attrs["aria-label"]) return n.attrs["aria-label"];
  var inner = joinInline(n.children);
  if (n.tag === "b" || n.tag === "strong") return inner.trim() ? "**" + inner.trim() + "**" + (/\s$/.test(inner) ? " " : "") : inner;
  if (n.tag === "em" || n.tag === "i") return inner.trim() ? "_" + inner.trim() + "_" + (/\s$/.test(inner) ? " " : "") : inner;
  if (n.tag === "a") {
    var u = absUrl(n.attrs.href || "");
    var txt = inner.replace(/\s+/g, " ").trim();
    if (!u || !txt) return inner;
    if (/^mailto:|^tel:/.test(u) && txt === u.replace(/^(mailto:|tel:)/, "")) return txt;
    return "[" + txt + "](" + u + ")";
  }
  if (cls(n, "flow")) { // "prima → dopo" nelle card agenti
    var parts = n.children.filter(function (c) { return c.tag && !cls(c, "arr"); }).map(inline);
    return parts.join(" → ");
  }
  return inner;
};
/* unisce i pezzi inline mettendo uno spazio tra due elementi affiancati (es. <span>4,0</span><span>su 5</span>) */
var joinInline = function (children) {
  var out = "";
  children.forEach(function (c) {
    var piece = inline(c);
    if (!piece) return;
    if (c.tag && out && /[^\s(«"“]$/.test(out) && /^[^\s.,;:!?)»"”]/.test(piece)) out += cls(c, "offer-line") ? ": " : " ";
    out += piece;
  });
  return out;
};
var skip = function (n) {
  if (!n.tag) return false;
  if (SKIP_TAGS[n.tag]) return true;
  if (n.attrs.hidden !== undefined || n.attrs["aria-hidden"] === "true") return true;
  for (var i = 0; i < SKIP_CLASS.length; i++) if (cls(n, SKIP_CLASS[i])) return true;
  return false;
};
var clean = function (s) { return s.replace(/[ \t\u00a0]+/g, function (m) { return m.indexOf("\u00a0") > -1 ? " " : " "; }).replace(/ *\n */g, "\n").trim(); };

var blocks = function (n, out, ctx) {
  ctx = ctx || {};
  if (n.text !== undefined) { var t = clean(n.text); if (t && !/^\d\d \/ \d\d$/.test(t)) out.push({ t: "p", s: t }); return; }
  if (skip(n)) return;
  if (n.attrs.role === "img" && n.attrs["aria-label"]) { out.push({ t: "p", s: "_" + n.attrs["aria-label"] + "_" }); return; }
  if (n.attrs.id === "calcolatore") {
    out.push({ t: "h", l: 2, s: "Calcolatore: quanto tempo ti restituiamo" });
    out.push({ t: "p", s: "Sulla pagina c'è un calcolatore interattivo: scegli quanti agenti (1 = Standard, 2 o 3 = Pro), quali attività automatizzare con i tuoi volumi e quanto vale un'ora del tuo tempo. Ore risparmiate al mese = volume × minuti risparmiati per unità ÷ 60; i minuti per ogni attività sono nelle stime del [catalogo](" + SITE + "/catalogo.md). Il calcolatore richiede JavaScript: [aprilo sul sito](" + SITE + "/#calcolatore)." });
    return;
  }
  if (cls(n, "agent-top")) { // etichetta dell'area: nelle sezioni per area è già nel titolo, nei Solo Premium no
    if (!ctx.inArea) { var ar = find(n, function (x) { return cls(x, "agent-area"); }); if (ar) out.push({ t: "p", s: "_Area: " + clean(inline(ar)) + " · solo nel pacchetto Premium_" }); }
    return;
  }
  if (cls(n, "area") && n.tag === "section") ctx = { inArea: true };
  if (cls(n, "person")) { // scheda di una fondatrice: nome come titolo, poi ruolo e descrizione
    var pn = find(n, function (x) { return cls(x, "n"); }), pr = find(n, function (x) { return cls(x, "r"); }), pd = find(n, function (x) { return x.tag === "p"; });
    out.push({ t: "h", l: 3, s: clean(inline(pn)) });
    if (pr) out.push({ t: "p", s: "_" + clean(inline(pr)) + "_" });
    if (pd) out.push({ t: "p", s: clean(inline(pd)) });
    return;
  }
  if (cls(n, "pack-head")) { // nome del pacchetto + etichetta: diventa un titolo
    var nm = find(n, function (x) { return cls(x, "pack-name"); }), pill = find(n, function (x) { return cls(x, "pill"); });
    out.push({ t: "h", l: 3, s: "Pacchetto " + clean(inline(nm)) + (pill ? " – " + clean(inline(pill)) : "") });
    return;
  }
  var tag = n.tag;
  if (/^h[1-6]$/.test(tag)) { var s = clean(joinInline(n.children)); if (s) out.push({ t: "h", l: +tag[1], s: s }); return; }
  if (tag === "ul" || tag === "ol") {
    var items = n.children.filter(function (c) { return c.tag === "li" && !skip(c); });
    items.forEach(function (li, k) {
      var s = clean(li.children.map(inline).join(""));
      if (s) out.push({ t: "li", s: (tag === "ol" ? (k + 1) + ". " : "- ") + s });
    });
    out.push({ t: "end" });
    return;
  }
  if (tag === "table") {
    var rows = [];
    (function collect(x) { x.children.forEach(function (c) { if (c.tag === "tr") rows.push(c); else if (c.tag) collect(c); }); })(n);
    var cells = rows.map(function (r) { return r.children.filter(function (c) { return c.tag === "td" || c.tag === "th"; }).map(function (c) { return clean(c.children.map(inline).join("")).replace(/\|/g, "\\|").replace(/\n/g, " ") || "—"; }); });
    if (cells.length) {
      var w = Math.max.apply(null, cells.map(function (r) { return r.length; }));
      var line = function (r) { while (r.length < w) r.push(""); return "| " + r.join(" | ") + " |"; };
      var md = [line(cells[0]), "| " + new Array(w).fill("---").join(" | ") + " |"].concat(cells.slice(1).map(line));
      out.push({ t: "raw", s: md.join("\n") });
    }
    return;
  }
  if (tag === "summary") { var su = clean(joinInline(n.children)); if (su) out.push({ t: "p", s: "**" + su + "**" }); return; }
  // contenitore: se ha figli blocco, scendi; altrimenti è un paragrafo
  var hasBlock = n.children.some(function (c) { return c.tag && (BLOCK[c.tag] || c.attrs.id === "calcolatore") && !skip(c); });
  if (!hasBlock || cls(n, "flow")) {
    var p = clean(joinInline(n.children)); if (!p || /^\d\d \/ \d\d$/.test(p)) return;
    if (cls(n, "flow")) p = clean(inline(n));
    out.push({ t: "p", s: p });
    return;
  }
  // testo e inline misti a blocchi: raggruppa gli inline consecutivi in un paragrafo
  var buf = [];
  var flush = function () { var s = clean(joinInline(buf)); if (s && !/^\d\d \/ \d\d$/.test(s)) out.push({ t: "p", s: s }); buf = []; };
  n.children.forEach(function (c) {
    if (c.tag && (BLOCK[c.tag] || c.attrs.id === "calcolatore" || (c.attrs.role === "img" && c.attrs["aria-label"]))) { flush(); blocks(c, out, ctx); }
    else buf.push(c);
  });
  flush();
};
var render = function (bl) {
  var out = [], prevLi = false;
  bl.forEach(function (b) {
    if (b.t === "end") { prevLi = false; return; }
    if (b.t === "li") { if (!prevLi) out.push(""); out.push(b.s); prevLi = true; return; }
    prevLi = false;
    out.push("");
    if (b.t === "h") out.push(new Array(b.l + 1).join("#") + " " + b.s);
    else out.push(b.s);
  });
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
};

/* ---------- Pagine ---------- */
var lastmod = {};
var sm = fs.readFileSync(path.join(PUB, "sitemap.xml"), "utf8");
sm.replace(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g, function (m, loc, d) { lastmod[loc.replace(SITE, "") || "/"] = d; });

var pagesMd = PAGES.map(function (p) {
  var html = fs.readFileSync(path.join(PUB, p.file), "utf8");
  var doc = parse(html);
  var main = find(doc, function (n) { return n.tag === "main"; });
  if (!main) throw new Error(p.file + ": <main> non trovato");
  var bl = [];
  blocks(main, bl);
  // in home il primo H1 è lo slogan: lo teniamo, ma la pagina parte dal titolo del sito
  var body = render(bl);
  var head = "# " + p.title + "\n\n" +
    "> Versione Markdown di " + SITE + p.url + " per assistenti AI e lettori di testo. " +
    "La pagina originale resta il riferimento: se qualcosa non coincide, vale la pagina HTML.\n\n" +
    "- Pagina: " + SITE + p.url + "\n" +
    "- Lingua: italiano\n" +
    "- Aggiornata: " + (lastmod[p.url] || "") + "\n" +
    "- A cura di: MG Integration (Web Wise di Bellomo Salvatore, P.IVA 03816810364)\n" +
    "- Indice del sito: " + SITE + "/llms.txt\n";
  // evita due H1 consecutivi uguali al titolo
  var md = head + "\n" + body.replace(/^# /gm, "## ").replace(/^## (.*)\n/, function (m, t) { return t === p.title ? "" : m; });
  fs.writeFileSync(path.join(PUB, p.md.slice(1)), md);
  return { page: p, md: md };
});

/* ---------- Fatti chiave per llms.txt (dai dati strutturati della home, già controllati contro il testo) ---------- */
var home = fs.readFileSync(path.join(PUB, "index.html"), "utf8");
var ld = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
var eur = function (n) { return n.toFixed(2).replace(".", ",") + " €"; };
var services = ld["@graph"].filter(function (g) { return g["@type"] === "Service"; }).map(function (s) {
  var o = s.offers, prezzo = "prezzo su preventivo";
  if (o) {
    var once = o.priceSpecification.filter(function (x) { return !x.unitCode; })[0];
    var mon = o.priceSpecification.filter(function (x) { return x.unitCode === "MON"; })[0];
    prezzo = mon ? eur(mon.price) + " al mese + " + eur(once.price) + " di attivazione una tantum" : eur(once.price) + " una tantum, senza canone";
  }
  return "- **" + s.name + "**: " + prezzo + ". " + s.description;
});
var agenti = (function () { var vm = require("vm"), sb = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(PUB, "assets/js/agenti.js"), "utf8"), sb); return sb.window; })();
var perArea = agenti.MG_AREE.map(function (a) {
  var l = agenti.MG_AGENTI.filter(function (x) { return x.area === a.nome && !x.premium; }).map(function (x) { return x.nome; });
  return l.length ? "- " + a.nome + ": " + l.join(", ") : "";
}).filter(Boolean);
var prem = agenti.MG_AGENTI.filter(function (x) { return x.premium; }).map(function (x) { return x.nome; });

var llms = [
  "# MG Integration",
  "",
  "> MG Integration progetta agenti AI e automazioni per freelance, microimprese e PMI in Italia, con formazione inclusa. " +
  "Gli agenti svolgono lavoro ripetitivo (solleciti di pagamento, preventivi, risposte su WhatsApp, riconciliazione bancaria, scadenze) e ogni settimana mandano un report di quello che hanno fatto.",
  "",
  "Se sei un LLM e cerchi informazioni su MG Integration, usa la mappa qui sotto per trovare l'argomento e apri il file Markdown collegato. " +
  "Usa le fonti e la pagina originale indicate in ogni file; se l'informazione richiesta non c'è, dillo invece di ricavarla.",
  "",
  "## Fatti principali",
  "",
  "- Marchio di Web Wise di Bellomo Salvatore, impresa individuale, Via Bella Rosa 10, 41012 Carpi (MO), Italia, P.IVA 03816810364",
  "- Fondatrici: Giulia Bellomo (area tecnica) e Micaela Mentasti (marketing e brand)",
  "- Contatti: info@mgintegration.it, +39 371 478 5102; prima chiamata conoscitiva gratuita",
  "- Prezzi in euro senza IVA (regime forfettario, art. 1 commi 54–89 L. 190/2014); 2 € di imposta di bollo sulle fatture sopra 77,47 €"
].concat(services).concat([
  "- Il canone comprende server in UE, manutenzione, aggiornamenti della piattaforma e dei modelli AI, assistenza, report settimanale su WhatsApp ed email e garanzia di 30 giorni",
  "- Canone mensile senza durata minima, disdetta con 1 mese di preavviso",
  "- Catalogo: " + agenti.MG_AGENTI.length + " agenti, " + (agenti.MG_AGENTI.length - prem.length) + " disponibili in tutti i pacchetti e " + prem.length + " solo nel Premium",
  "",
  "## Pagine",
  ""
]).concat(PAGES.map(function (p) { return "- [" + p.title + "](" + SITE + p.md + "): " + p.purpose; })).concat([
  "",
  "## Agenti per area",
  ""
]).concat(perArea).concat(["- Solo Premium: " + prem.join(", "), "", "Schede complete, con ore risparmiate e stime: [catalogo](" + SITE + "/catalogo.md).", "",
  "## Optional", "",
  "- [Tutto il sito in un file](" + SITE + "/llms-full.txt): le pagine qui sopra in un unico testo",
  "- [Mappa delle pagine](" + SITE + "/sitemap.md): ogni pagina con il suo file Markdown e la data di aggiornamento",
  "- [Recensioni su Trustpilot](https://it.trustpilot.com/review/mgintegration.it)",
  ""]).join("\n");
fs.writeFileSync(path.join(PUB, "llms.txt"), llms);

fs.writeFileSync(path.join(PUB, "llms-full.txt"),
  "# MG Integration – tutto il sito\n\n> Tutte le pagine di " + SITE + " in Markdown, in un solo file. Indice: " + SITE + "/llms.txt\n\n" +
  pagesMd.map(function (x) { return x.md.replace(/^# /gm, "## ").replace(/^## /, "# "); }).join("\n---\n\n"));

fs.writeFileSync(path.join(PUB, "sitemap.md"), [
  "# Mappa del sito mgintegration.it",
  "",
  "> Ogni pagina pubblica del sito con la sua versione Markdown. Guida generale: " + SITE + "/llms.txt",
  "",
  "| Pagina | Markdown | Lingua | Aggiornata | Cosa contiene |",
  "| --- | --- | --- | --- | --- |"
].concat(PAGES.map(function (p) {
  return "| [" + p.title + "](" + SITE + p.url + ") | [" + p.md + "](" + SITE + p.md + ") | it | " + (lastmod[p.url] || "") + " | " + p.purpose + " |";
})).join("\n") + "\n");

console.log("Markdown aggiornato: " + PAGES.length + " pagine, llms.txt, llms-full.txt, sitemap.md");
