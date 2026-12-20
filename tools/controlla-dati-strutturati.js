#!/usr/bin/env node
/* Controlla i dati strutturati (JSON-LD) di tutte le pagine in public/ e i file per gli assistenti AI:
   - ogni blocco deve essere JSON valido
   - ogni prezzo ("price") deve comparire anche nel testo visibile della pagina, scritto all'italiana (34,99)
   - llms.txt, llms-full.txt, sitemap.md e i file .md devono esistere e ogni link interno deve portare a un file vero
   Se qualcosa non torna esce con errore: su Netlify il deploy si ferma e resta online la versione precedente.
   Serve a non lasciare nei dati strutturati un prezzo vecchio quando cambia il listino.
       node tools/controlla-dati-strutturati.js */
"use strict";
var fs = require("fs");
var path = require("path");

var dir = path.join(__dirname, "..", "public");
var errori = [], blocchi = 0, prezzi = 0;

var testoVisibile = function (html) {
  return html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
};
var cercaPrezzi = function (o, out) {
  if (Array.isArray(o)) o.forEach(function (x) { cercaPrezzi(x, out); });
  else if (o && typeof o === "object") Object.keys(o).forEach(function (k) {
    if (k === "price") out.push(o[k]); else cercaPrezzi(o[k], out);
  });
  return out;
};

fs.readdirSync(dir).filter(function (f) { return /\.html$/.test(f); }).forEach(function (f) {
  var html = fs.readFileSync(path.join(dir, f), "utf8");
  var testo = testoVisibile(html);
  var re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, m;
  while ((m = re.exec(html))) {
    blocchi++;
    var dati;
    try { dati = JSON.parse(m[1]); } catch (e) { errori.push(f + ": JSON-LD non valido (" + e.message + ")"); continue; }
    cercaPrezzi(dati, []).forEach(function (p) {
      prezzi++;
      var it = Number(p).toFixed(2).replace(".", ",");
      if (testo.indexOf(it + " €") < 0) errori.push(f + ": il prezzo " + it + " € è nei dati strutturati ma non nel testo della pagina");
    });
  }
});

/* File Markdown e llms.txt: esistono e i link interni portano a file veri */
var linkInterni = 0;
var esiste = function (u) {
  var p = u.replace(/^https:\/\/mgintegration\.it/, "").split(/[?#]/)[0] || "/";
  var cand = p === "/" ? ["index.html"] : [p.slice(1), p.slice(1) + ".html"];
  return cand.some(function (c) { return fs.existsSync(path.join(dir, c)); });
};
["llms.txt", "llms-full.txt", "sitemap.md", "index.md", "catalogo.md", "chi-siamo.md", "privacy.md", "cookie.md"].forEach(function (f) {
  var file = path.join(dir, f);
  if (!fs.existsSync(file)) { errori.push(f + ": manca"); return; }
  var t = fs.readFileSync(file, "utf8");
  if (t.trim().split(/\s+/).length < 50) errori.push(f + ": troppo corto, probabilmente generato male");
  (t.match(/https:\/\/mgintegration\.it[^\s)>\]|]*/g) || []).forEach(function (u) {
    linkInterni++;
    if (!esiste(u)) errori.push(f + ": il link " + u + " non porta a nessun file");
  });
});

if (errori.length) {
  console.error("Dati strutturati da correggere:\n- " + errori.join("\n- "));
  process.exit(1);
}
console.log("Dati strutturati ok: " + blocchi + " blocchi JSON-LD, " + prezzi + " prezzi presenti anche nel testo. " +
  "Markdown ok: 8 file, " + linkInterni + " link interni verificati.");
