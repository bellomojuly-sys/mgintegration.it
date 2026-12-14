/* MG Integration — HTML delle card agenti
   Unica fonte del markup delle card: la usano sia il browser (main.js)
   sia lo script tools/prerender-catalogo.js, che scrive le card direttamente
   dentro catalogo.html. Così il catalogo si legge anche senza JavaScript
   (motori di ricerca e crawler delle AI) e il browser ridisegna lo stesso HTML. */
(function (root) {
  "use strict";

  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var slug = function (s) {
    return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-");
  };
  var arrow = '<svg class="ic" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-7-7l7 7l-7 7"/></svg>';
  var bot = '<span class="bot" aria-hidden="true"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2m16 0h2m-7-1v2m-6-2v2"/></svg></span>';

  /* Ore risparmiate: "circa X–Y ore al mese" + giornate di lavoro all'anno (8 ore l'una) */
  var saveBox = function (a) {
    if (!a.ore) return "";
    var gg = Math.round(a.ore[1] * 12 / 8);
    return '<div class="save">' +
      '<p class="save-h">Ti fa risparmiare circa <b>' + a.ore[0] + "–" + a.ore[1] + " ore</b> al mese</p>" +
      '<p class="save-y">fino a ' + gg + " giornate di lavoro all’anno</p>" +
      '<p class="save-s">Stima: ' + esc(a.stima) + "." + (a.extra ? " " + esc(a.extra) : "") + "</p>" +
      (a.calc
        ? '<a class="save-go" data-verify="' + a.id + '" href="index.html?agente=' + a.id + '#calcolatore">Verificalo direttamente ' + arrow + "</a>"
        : '<a class="save-go" href="index.html#contatti">Verificalo nella chiamata gratuita ' + arrow + "</a>") +
      "</div>";
  };

  var card = function (a, opts) {
    opts = opts || {};
    var tag = "article";
    var attrs = opts.link ? "" : ' id="agente-' + a.id + '"';
    var title = opts.link
      ? '<a class="agent-link" href="catalogo.html#agente-' + a.id + '">' + esc(a.nome) + "</a>"
      : esc(a.nome);
    var need = (!opts.link && a.serve && a.serve.length)
      ? '<details class="need"><summary>Cosa ci serve per partire</summary><ul>' +
        a.serve.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul></details>"
      : "";
    return "<" + tag + ' class="agent card' + (opts.link ? " linked" : "") + '"' + attrs + ">" +
      '<div class="agent-top"><span class="agent-area">' + esc(a.area) + "</span>" +
      '<span class="agent-badges">' + (a.premium ? '<span class="badge-prem">Premium</span>' : "") + bot + "</span></div>" +
      "<h3>" + title + "</h3>" +
      '<p class="problem">' + esc(a.problema) + "</p>" +
      '<p class="desc">' + esc(a.desc) + "</p>" +
      saveBox(a) +
      '<div class="flow"><span class="from">' + esc(a.da) + '</span><span class="arr">' + arrow + '</span><span class="to">' + esc(a.a) + "</span></div>" +
      need +
      "</" + tag + ">";
  };

  /* Catalogo: vista per area, agenti Solo Premium e barra delle aree */
  var catalogo = function (AGENTI, AREE) {
    var base = AGENTI.filter(function (a) { return !a.premium; });
    var prem = AGENTI.filter(function (a) { return a.premium; });
    return {
      base: base,
      aree: AREE.map(function (ar) {
        var list = base.filter(function (a) { return a.area === ar.nome; });
        if (!list.length) return "";
        return '<section class="area wrap" id="' + slug(ar.nome) + '" aria-labelledby="h-' + slug(ar.nome) + '">' +
          '<div class="area-head"><h2 id="h-' + slug(ar.nome) + '">' + esc(ar.nome) + "</h2><p>" + esc(ar.intro) + "</p></div>" +
          '<div class="ag-grid">' + list.map(function (a) { return card(a); }).join("") + "</div></section>";
      }).join(""),
      premium: prem.map(function (a) { return card(a); }).join(""),
      barra: AREE.map(function (ar) {
        var n = base.filter(function (a) { return a.area === ar.nome; }).length;
        return n ? '<a class="chip" href="#' + slug(ar.nome) + '">' + esc(ar.nome) + "</a>" : "";
      }).join("") + '<a class="chip prem" href="#solo-premium">Solo Premium</a>'
    };
  };

  var api = { esc: esc, slug: slug, arrow: arrow, card: card, catalogo: catalogo };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MG_CARD = api;
})(this);
