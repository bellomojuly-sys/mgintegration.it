# mgintegration.it

Sito statico di MG Integration, pubblicato su Netlify. Ogni push sul ramo `main` aggiorna il sito da solo.

## Struttura

- `public/` — il sito: pagine HTML, `assets/` (CSS, JS, font, immagini), `robots.txt`, `sitemap.xml`
- `public/assets/js/agenti.js` — **unica fonte del catalogo agenti** (nomi, descrizioni, ore risparmiate, dati del calcolatore)
- `public/assets/js/agenti-card.js` — l'HTML delle card, usato sia dal browser sia dallo script di build
- `tools/prerender-catalogo.js` — scrive le card dentro `public/catalogo.html`, così il catalogo si legge anche senza JavaScript (Google, Bing, ChatGPT, Claude, Perplexity)
- `tools/controlla-dati-strutturati.js` — controlla che i dati strutturati (JSON-LD) siano validi e che ogni prezzo sia scritto anche nella pagina; se no, il deploy si ferma
- `netlify.toml` — comando di build, cartella pubblicata, intestazioni

## Modificare il catalogo

1. Cambia `public/assets/js/agenti.js`.
2. Fai commit e push: Netlify lancia da solo `node tools/prerender-catalogo.js`.

Per vedere il risultato in locale prima del push:

```bash
node tools/prerender-catalogo.js
```

```bash
python3 -m http.server 8000 --directory public
```

poi apri http://localhost:8000/catalogo.html (in locale servono gli indirizzi con `.html`; online funzionano anche senza).

## Dati strutturati

- `index.html`: Organization (ragione sociale, P.IVA, sede), WebSite e un Service con prezzi per ogni pacchetto
- `catalogo.html`: un Service per agente, scritto da `tools/prerender-catalogo.js` con gli stessi testi delle card
- `chi-siamo.html`: AboutPage e le due fondatrici; `privacy.html` e `cookie.html`: breadcrumb

**Se cambia il listino**, aggiorna i prezzi sia nel testo di `index.html` sia nel blocco JSON-LD in cima alla pagina: se non coincidono, il controllo ferma il deploy e resta online la versione precedente.

## Modulo contatti

Il modulo in `public/index.html` usa Netlify Forms (`data-netlify="true"`, campo anti-spam `bot-field`) e rimanda a `/grazie`. Non togliere questi attributi.

## Dopo ogni modifica ai contenuti

Aggiorna `lastmod` in `public/sitemap.xml` per le pagine cambiate.
