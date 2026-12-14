/* MG Integration — script del sito (menu, animazione, card agenti) */

/* Link del calendario per la chiamata gratuita di 15 minuti (Calendly, Google Calendar, Cal.com…).
   Lasciato vuoto: i pulsanti portano al modulo "Chiamata gratuita" in fondo alla home.
   Compilato: i pulsanti aprono direttamente il calendario per scegliere giorno e ora. */
var MG_BOOKING_URL = "";

(function () {
  "use strict";

  /* ---------- Prenotazione chiamata gratuita ---------- */
  if (MG_BOOKING_URL) {
    Array.prototype.forEach.call(document.querySelectorAll(".navcta, a.cta[href$='#contatti'], .booking-link"), function (a) {
      a.href = MG_BOOKING_URL;
      a.target = "_blank";
      a.rel = "noopener";
      a.hidden = false;
    });
  }

  /* ---------- Menu mobile ---------- */
  var menu = document.getElementById("menu-mobile");
  var openBtn = document.querySelector(".menubtn");
  if (menu && openBtn) {
    var closeBtn = menu.querySelector(".close");
    var setMenu = function (open) {
      menu.classList.toggle("open", open);
      openBtn.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
      if (open && closeBtn) closeBtn.focus();
    };
    openBtn.addEventListener("click", function () { setMenu(true); });
    if (closeBtn) closeBtn.addEventListener("click", function () { setMenu(false); openBtn.focus(); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); openBtn.focus(); } });
  }

  /* ---------- Pausa animazione hero ---------- */
  var stillBtn = document.querySelector(".still-btn");
  if (stillBtn) {
    stillBtn.addEventListener("click", function () {
      var page = document.querySelector(".page");
      var still = page.classList.toggle("still");
      stillBtn.setAttribute("aria-pressed", String(still));
      stillBtn.textContent = still ? "Riprendi l’animazione" : "Metti in pausa l’animazione";
    });
  }

  /* ---------- La porta: è l'ingresso del sito ----------
     Finché la porta è chiusa si vedono solo lo slogan e la porta (classe "locked" su <html>).
     Toccando la porta (o lo slogan) si apre e compare tutto il resto del sito. */
  var root = document.documentElement;
  var door = document.querySelector(".door");
  if (door && root.classList.contains("js")) {
    var content = document.getElementById("door-content");
    var jumpTo = function (el) {
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset - 81);
      root.style.scrollBehavior = "";
    };
    var openDoor = function (then) {
      if (door.classList.contains("open")) { if (then) then(); return; }
      door.style.height = door.offsetHeight + "px";
      door.classList.add("open");
      if (content) content.inert = false;
      requestAnimationFrame(function () { door.style.height = door.scrollHeight + "px"; });
      setTimeout(function () {
        door.style.height = "";
        root.classList.remove("locked");
        if (then) then();
      }, 1900);
    };
    if (root.classList.contains("locked")) {
      if (content) content.inert = true;
    } else {
      // arrivo da un link (es. index.html#contatti): porta già aperta
      door.classList.add("open");
    }
    // toccare la porta la apre
    door.addEventListener("click", function () { openDoor(); });
    // lo slogan e il pulsante "Apri la porta": vai alla porta e aprila
    Array.prototype.forEach.call(document.querySelectorAll(".open-door"), function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        jumpTo(door);
        setTimeout(function () { openDoor(); }, 450);
      });
    });
    // i link del menu verso sezioni ancora chiuse: prima si apre la porta, poi si va lì
    document.addEventListener("click", function (e) {
      if (!root.classList.contains("locked")) return;
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.classList.contains("open-door")) return;
      var id = a.getAttribute("href").slice(1);
      var target = id && document.getElementById(id);
      if (!target || target === door || door.contains(target) || target.closest(".hero")) return;
      e.preventDefault();
      jumpTo(door);
      setTimeout(function () {
        openDoor(function () { target.scrollIntoView({ behavior: "smooth", block: "start" }); });
      }, 300);
    }, true);
  }

  /* ---------- Valori a scorrimento ---------- */
  var vals = document.querySelector(".values-marquee .values");
  if (vals && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
    Array.prototype.slice.call(vals.children).forEach(function (c) {
      var k = c.cloneNode(true);
      k.setAttribute("aria-hidden", "true");
      k.inert = true;
      vals.appendChild(k);
    });
    vals.classList.add("loop");
  }

  /* ---------- Card agente ---------- */
  var AGENTI = window.MG_AGENTI || [];
  var AREE = window.MG_AREE || [];

  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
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

  /* ---------- Home: vetrina ---------- */
  var vetrina = document.getElementById("vetrina-agenti");
  if (vetrina) {
    vetrina.innerHTML = AGENTI.filter(function (a) { return a.vetrina; })
      .map(function (a) { return card(a, { link: true }); }).join("");
  }

  /* ---------- Catalogo ---------- */
  var cat = document.getElementById("catalogo-aree");
  if (cat) {
    var slug = function (s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-"); };
    var base = AGENTI.filter(function (a) { return !a.premium; });
    var prem = AGENTI.filter(function (a) { return a.premium; });

    var areasHTML = AREE.map(function (ar) {
      var list = base.filter(function (a) { return a.area === ar.nome; });
      if (!list.length) return "";
      return '<section class="area wrap" id="' + slug(ar.nome) + '" aria-labelledby="h-' + slug(ar.nome) + '">' +
        '<div class="area-head"><h2 id="h-' + slug(ar.nome) + '">' + esc(ar.nome) + "</h2><p>" + esc(ar.intro) + "</p></div>" +
        '<div class="ag-grid">' + list.map(function (a) { return card(a); }).join("") + "</div></section>";
    }).join("");
    var sortedHTML = function () {
      var list = base.slice().sort(function (x, y) {
        return (y.ore[1] - x.ore[1]) || (y.ore[0] - x.ore[0]);
      });
      return '<section class="area wrap" id="ore" aria-labelledby="h-ore">' +
        '<div class="area-head"><h2 id="h-ore">Più ore risparmiate</h2><p>Tutti gli agenti dei pacchetti Standard e Pro, dal più al meno generoso con il tuo tempo.</p><button type="button" class="ghost back-areas" data-sort="area">Torna alla vista per area</button></div>' +
        '<div class="ag-grid">' + list.map(function (a) { return card(a); }).join("") + "</div></section>";
    };
    var sortBtns = Array.prototype.slice.call(document.querySelectorAll(".sortbar button"));
    var areabarNav = document.querySelector(".areabar");
    var watchAreas = function () {};
    var setSort = function (mode, scroll) {
      cat.innerHTML = mode === "ore" ? sortedHTML() : areasHTML;
      if (mode !== "ore") watchAreas();
      if (areabarNav) areabarNav.hidden = mode === "ore";
      sortBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-sort") === mode)); });
      var back = cat.querySelector(".back-areas");
      if (back) back.addEventListener("click", function () { setSort("area", true); });
      if (scroll) cat.scrollIntoView({ block: "start" });
    };
    sortBtns.forEach(function (b) {
      b.addEventListener("click", function () { setSort(b.getAttribute("data-sort"), true); });
    });
    setSort(location.hash === "#ore" ? "ore" : "area", false);

    var premGrid = document.getElementById("premium-agenti");
    if (premGrid) premGrid.innerHTML = prem.map(function (a) { return card(a); }).join("");

    // Barra delle aree
    var bar = document.getElementById("areabar");
    if (bar) {
      bar.innerHTML = AREE.map(function (ar) {
        var n = base.filter(function (a) { return a.area === ar.nome; }).length;
        return n ? '<a class="chip" href="#' + slug(ar.nome) + '">' + esc(ar.nome) + "</a>" : "";
      }).join("") + '<a class="chip prem" href="#solo-premium">Solo Premium</a>';

      // evidenzia l'area visibile (si ricollega ogni volta che le aree vengono ridisegnate)
      var chips = Array.prototype.slice.call(bar.querySelectorAll(".chip"));
      var io = null;
      watchAreas = function () {
        if (!("IntersectionObserver" in window)) return;
        if (io) io.disconnect();
        var targets = chips.map(function (c) { return document.querySelector(c.getAttribute("href")); });
        io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            chips.forEach(function (c, i) {
              var on = targets[i] === en.target;
              c.classList.toggle("on", on);
              if (on && c.scrollIntoView && bar.scrollWidth > bar.clientWidth) {
                bar.scrollTo({ left: c.offsetLeft - 16, behavior: "smooth" });
              }
            });
          });
        }, { rootMargin: "-45% 0px -50% 0px" });
        targets.forEach(function (t) { if (t) io.observe(t); });
      };
      watchAreas();
    }

    // Arrivo da un link della vetrina: evidenzia la card
    var flash = function () {
      var h = location.hash;
      if (h.indexOf("#agente-") !== 0) return;
      var el = document.getElementById(h.slice(1));
      if (!el) return;
      el.scrollIntoView({ block: "start" });
      el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
      var d = el.querySelector("details"); if (d) d.open = true;
    };
    window.addEventListener("hashchange", flash);
    flash();
  }


  /* ---------- Calcolatore: quanto tempo ti restituiamo ----------
     1. quanti agenti (1 = Standard, 2 o 3 = Pro)  2. quali lavori, con il volume  3. quanto vale un'ora
     ore al mese = volume × minuti risparmiati ÷ 60 (dati in agenti.js, campo calc)
     valore al mese = ore × €/h · spesa primo anno = attivazione + 12 × canone
     mesi per ripagare l'attivazione = attivazione ÷ (valore al mese − canone) */
  var rows = document.getElementById("calc-rows");
  if (rows) {
    var PACK = {
      Standard: { setup: 149.99, canone: 24.99 },
      Pro: { setup: 259.99, canone: 34.99 }
    };
    var DEFAULTS = ["preventivi", "solleciti", "fornitori"];
    var pool = AGENTI.filter(function (a) { return a.calc && !a.premium; });
    var byId = {};
    pool.forEach(function (a) { byId[a.id] = a; });
    // numeri all'italiana: 8.147 e 679,87 (toLocaleString non mette il punto sotto i 10.000)
    var nf = function (n, d) {
      var p = n.toFixed(d || 0).split(".");
      return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (p[1] ? "," + p[1] : "");
    };
    var eur = function (n, d) { return nf(n, d === undefined ? (n < 100 ? 2 : 0) : d) + " €"; };
    var optHTML = AREE.map(function (ar) {
      var l = pool.filter(function (a) { return a.area === ar.nome; });
      return l.length ? '<optgroup label="' + esc(ar.nome) + '">' + l.map(function (a) {
        return '<option value="' + a.id + '">' + esc(a.calc.t) + "</option>";
      }).join("") + "</optgroup>" : "";
    }).join("");
    var count = 1;
    var chosen = [DEFAULTS[0]];
    var vols = {};
    var rateIn = document.getElementById("calc-rate");
    var set = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };

    var draw = function () {
      rows.innerHTML = chosen.map(function (id, i) {
        var a = byId[id];
        return '<div class="calc-row">' +
          '<label class="calc-pick">' + (count > 1 ? '<span class="calc-k">Attività ' + (i + 1) + "</span>" : '<span class="sr-only">Attività</span>') +
          '<select data-i="' + i + '">' + optHTML + "</select></label>" +
          '<label class="calc-vol"><span class="calc-q">' + esc(a.calc.q) + "</span>" +
          '<input type="number" inputmode="decimal" min="0" step="any" data-v="' + i + '" value="' + (vols[id] !== undefined ? vols[id] : a.calc.v) + '"></label>' +
          '<p class="calc-h" data-h="' + i + '"></p></div>';
      }).join("");
      Array.prototype.forEach.call(rows.querySelectorAll("select"), function (sel, i) {
        sel.value = chosen[i];
        Array.prototype.forEach.call(sel.options, function (o) {
          o.disabled = chosen.indexOf(o.value) > -1 && o.value !== chosen[i];
        });
      });
      set("lab-job", count > 1 ? "Quali attività vuoi automatizzare?" : "Quale attività vuoi automatizzare?");
      var hint = document.getElementById("calc-hint");
      hint.hidden = count !== 2;
      hint.textContent = "Con 2 agenti il terzo è in regalo, fino al 1° marzo.";
      calc();
    };
    var calc = function () {
      var ore = 0;
      chosen.forEach(function (id, i) {
        var a = byId[id];
        var inp = rows.querySelector('[data-v="' + i + '"]');
        var v = Math.max(0, parseFloat(String(inp.value).replace(",", ".")) || 0);
        vols[id] = inp.value;
        var oh = v * a.calc.k / 60, r1 = Math.round(oh);
        ore += oh;
        rows.querySelector('[data-h="' + i + '"]').textContent = oh < 1 ? "Meno di un’ora risparmiata al mese" : "Circa " + r1 + (r1 === 1 ? " ora risparmiata" : " ore risparmiate") + " al mese";
      });
      var r = Math.max(0, parseFloat(String(rateIn.value).replace(",", ".")) || 0);
      Array.prototype.forEach.call(document.querySelectorAll(".calc-rates button"), function (b) {
        b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-rate")) === r));
      });
      var name = count === 1 ? "Standard" : "Pro", pk = PACK[name];
      var mese = ore * r, anno = mese * 12, costo = pk.setup + 12 * pk.canone;
      var oreR = Math.round(ore);
      set("r-ore", ore < 1 ? "meno di un’ora" : oreR + (oreR === 1 ? " ora" : " ore"));
      var gg = ore / 8;
      set("r-gg", gg >= 1.5 ? "Circa " + Math.round(gg) + " giornate di lavoro." : gg >= 1 ? "Più di una giornata di lavoro." : "");
      set("r-val", eur(mese, mese < 100 ? 0 : 0) + " al mese");
      set("r-cost", eur(pk.canone, 2) + " al mese");
      var max = Math.max(mese, pk.canone) || 1;
      document.getElementById("b-val").style.width = Math.max(2, mese / max * 100) + "%";
      document.getElementById("b-cost").style.width = Math.max(2, pk.canone / max * 100) + "%";
      var netto = mese - pk.canone, mesi = netto > 0 ? pk.setup / netto : Infinity;
      set("r-mesi", !isFinite(mesi) ? "Con questi numeri non conviene: parliamone e troviamo il lavoro giusto." :
        mesi < 1 ? "Si ripaga in meno di un mese." :
        "Si ripaga in circa " + Math.ceil(mesi) + (Math.ceil(mesi) === 1 ? " mese." : " mesi."));
    };

    // 1. quanti agenti
    var countBtns = document.querySelectorAll(".calc-count button");
    var setCount = function (n) {
      count = n;
      Array.prototype.forEach.call(countBtns, function (b) { b.setAttribute("aria-checked", String(Number(b.getAttribute("data-n")) === n)); });
      chosen = chosen.slice(0, n);
      DEFAULTS.concat(pool.map(function (a) { return a.id; })).forEach(function (id) {
        if (chosen.length < n && chosen.indexOf(id) < 0) chosen.push(id);
      });
      draw();
    };
    Array.prototype.forEach.call(countBtns, function (b) {
      b.addEventListener("click", function () { setCount(Number(b.getAttribute("data-n"))); });
    });
    // 2. lavori e volumi
    rows.addEventListener("change", function (e) {
      if (e.target.matches("select")) { chosen[Number(e.target.getAttribute("data-i"))] = e.target.value; draw(); }
    });
    rows.addEventListener("input", function (e) { if (e.target.matches("input")) calc(); });
    // 3. valore di un'ora
    Array.prototype.forEach.call(document.querySelectorAll(".calc-rates button"), function (b) {
      b.addEventListener("click", function () { rateIn.value = b.getAttribute("data-rate"); calc(); });
    });
    

    // arrivo da "Verificalo direttamente" (index.html?agente=...#calcolatore)
    var wanted = (location.search.match(/[?&]agente=([a-z0-9-]+)/) || [])[1];
    if (wanted && byId[wanted]) chosen = [wanted];
    setCount(1);

    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-verify]");
      if (!a || !byId[a.getAttribute("data-verify")]) return;
      e.preventDefault();
      chosen = [a.getAttribute("data-verify")];
      setCount(1);
      if (history.replaceState) history.replaceState(null, "", "?agente=" + chosen[0] + "#calcolatore");
      document.getElementById("calcolatore").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  /* ---------- Anno nel footer ---------- */
  var y = document.getElementById("anno");
  if (y) y.textContent = new Date().getFullYear();
})();
