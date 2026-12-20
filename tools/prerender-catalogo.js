#!/usr/bin/env node
/* Scrive le card degli agenti dentro catalogo.html, così il catalogo si legge
   anche senza JavaScript (Google, Bing e i crawler di ChatGPT, Claude, Perplexity).

   Da lanciare ogni volta che cambia assets/js/agenti.js o assets/js/agenti-card.js:
       node tools/prerender-catalogo.js
   Nessuna dipendenza: basta Node. Riscrive solo il contenuto tra i commenti
   <!-- prerender:... --> e <!-- /prerender:... -->. */
"use strict";
var fs = require("fs");
var path = require("path");
var vm = require("vm");

var root = path.join(__dirname, "..", "public");
var sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "assets/js/agenti.js"), "utf8"), sandbox);
var MGC = require(path.join(root, "assets/js/agenti-card.js"));
var built = MGC.catalogo(sandbox.window.MG_AGENTI, sandbox.window.MG_AREE);

/* Dati strutturati del catalogo: un Service per agente, con gli stessi testi delle card */
var AG = sandbox.window.MG_AGENTI;
var BASE = "https://mgintegration.it/";
var schema = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "CollectionPage", "@id": BASE + "catalogo#page", "url": BASE + "catalogo",
      "name": "Catalogo agenti AI – MG Integration", "inLanguage": "it-IT",
      "isPartOf": { "@id": BASE + "#website" }, "about": { "@id": BASE + "#org" },
      "mainEntity": { "@id": BASE + "catalogo#agenti" } },
    { "@type": "ItemList", "@id": BASE + "catalogo#agenti", "name": "Agenti AI di MG Integration",
      "numberOfItems": AG.length,
      "itemListElement": AG.map(function (a, i) {
        var ore = a.ore ? " Ti fa risparmiare circa " + a.ore[0] + "–" + a.ore[1] + " ore al mese (stima: " + a.stima + ")." : "";
        return { "@type": "ListItem", "position": i + 1, "item": {
          "@type": "Service", "@id": BASE + "catalogo#agente-" + a.id, "url": BASE + "catalogo#agente-" + a.id,
          "name": a.nome, "category": a.area,
          "description": a.problema + " " + a.desc + ore + (a.premium ? " Disponibile solo nel pacchetto Premium." : " Disponibile nei pacchetti Standard, Pro e Premium."),
          "provider": { "@id": BASE + "#org" } } };
      }) },
    { "@type": "BreadcrumbList", "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE },
      { "@type": "ListItem", "position": 2, "name": "Catalogo agenti", "item": BASE + "catalogo" } ] }
  ]
};
built.schema = '<script type="application/ld+json">\n' + JSON.stringify(schema).replace(/</g, "\\u003c") + "\n</script>";

var file = path.join(root, "catalogo.html");
var html = fs.readFileSync(file, "utf8");
["aree", "premium", "barra", "schema"].forEach(function (k) {
  var re = new RegExp("(<!-- prerender:" + k + " -->)[\\s\\S]*?(<!-- /prerender:" + k + " -->)");
  if (!re.test(html)) throw new Error("Segnaposto prerender:" + k + " non trovato in catalogo.html");
  html = html.replace(re, function (m, a, b) { return a + "\n" + built[k] + "\n" + b; });
});
fs.writeFileSync(file, html);
console.log("catalogo.html aggiornato: " + sandbox.window.MG_AGENTI.length + " agenti (" +
  built.base.length + " nei pacchetti, " + (sandbox.window.MG_AGENTI.length - built.base.length) + " Solo Premium).");
