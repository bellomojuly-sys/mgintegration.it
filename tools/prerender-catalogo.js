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

var file = path.join(root, "catalogo.html");
var html = fs.readFileSync(file, "utf8");
["aree", "premium", "barra"].forEach(function (k) {
  var re = new RegExp("(<!-- prerender:" + k + " -->)[\\s\\S]*?(<!-- /prerender:" + k + " -->)");
  if (!re.test(html)) throw new Error("Segnaposto prerender:" + k + " non trovato in catalogo.html");
  html = html.replace(re, function (m, a, b) { return a + "\n" + built[k] + "\n" + b; });
});
fs.writeFileSync(file, html);
console.log("catalogo.html aggiornato: " + sandbox.window.MG_AGENTI.length + " agenti (" +
  built.base.length + " nei pacchetti, " + (sandbox.window.MG_AGENTI.length - built.base.length) + " Solo Premium).");
