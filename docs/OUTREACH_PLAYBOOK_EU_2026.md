# NatureXpress EUDR — Ready-to-Send EU Outreach Playbook (2026–2027)

Zero guessing. Copy, replace `[Name]` and `[Company]`, and send.

## Golden Rule (Don't Break Trust)
- Lead with **their problem + a free browser tool** (`/tools/geojson-fixer`), never a sales pitch.
- Never claim physical on-farm survey crews in India.
- Always state clearly: **the free check runs locally in the browser** and **does not replace legal/deforestation assessment**.

---

## 1. Germany (DE) — 25 Target Accounts (Hamburg, Bremen, Specialty Roasters)

**Subject:** `Indischer Kaffee & EUDR: Kostenloser GPS-Check (lokal im Browser)`

```text
Hallo [Name],

beim Import von Rohkaffee aus Indien treten in Lieferanten-Dateien oft die gleichen Probleme auf: vertauschte Breiten-/Längengrade, Einzelpunkte auf Flächen über 4 ha oder selbstschneidende Polygone.

Wir haben ein kostenloses Tool gebaut, das CSV-, GeoJSON-, KML- oder Shapefile-Dateien direkt in Ihrem Browser prüft (keine Datenweitergabe) und sofort in Grün / Gelb / Rot trennt:
https://eudr.naturexpress.in/de

Beispiel-Käufer-Pass (synthetische Demo-Daten):
https://eudr.naturexpress.in/passport/demo

Falls ein paar Lieferanten-Plots rot sind, können Exporteure oder Kooperativen fehlende Koordinaten per WhatsApp-Sprachlink (Kannada, Malayalam, Tamil, Hindi, Englisch) nacherfassen.

Soll ich mir eine anonymisierte Beispieldatei von Ihnen kurz ansehen – oder reicht Ihnen das Tool?

Viele Grüße
[Your Name]
NatureXpress EUDR | WhatsApp: +91 80771 70715
```

*(English meaning: Highlights common Indian coffee GPS defects, links to `/de` + `/passport/demo`, explains browser-local privacy and remote multilingual WhatsApp self-capture, asks a low-pressure question.)*

---

## 2. Italy (IT) — 25 Target Accounts (Trieste, Genoa, Milan Roasters)

**Subject:** `Caffè indiano & EUDR: verifica GPS gratuita nel browser`

```text
Ciao [Name],

chi importa caffè verde dall’India riceve spesso file fornitori con coordinate invertite, punti singoli su appezzamenti > 4 ha o poligoni non chiusi.

Abbiamo creato una verifica gratuita che gira interamente nel vostro browser (senza login e senza invio di dati) e divide subito i lotti in Verde / Giallo / Rosso:
https://eudr.naturexpress.in/it

Esempio di Buyer Passport (dati sintetici demo):
https://eudr.naturexpress.in/passport/demo

Per i lotti Rossi che richiedono il dato reale, il vostro esportatore può usare un link vocale WhatsApp in Kannada, Malayalam, Tamil, Hindi o Inglese.

Se volete, posso inviarvi il dataset di test con errori tipici o fare un rapido riscontro su un file anonimizzato.

Un saluto,
[Your Name]
NatureXpress EUDR | WhatsApp: +91 80771 70715
```

---

## 3. Netherlands & Flanders (NL) — 10 Target Accounts (Rotterdam, Amsterdam, Antwerp)

**Subject:** `Indiase koffie & EUDR: gratis GPS-check (lokaal in de browser)`

```text
Hallo [Name],

bij groene koffie uit India zitten de fouten bijna altijd in de eerste mijl: verwisselde lat/lon, één punt voor percelen > 4 ha of dubbele coördinaten tussen telers.

Onze gratis check draait volledig lokaal in uw browser en zet bestanden direct in Groen / Oranje / Rood:
https://eudr.naturexpress.in/nl

Voorbeeld Buyer Passport (synthetische demo-data):
https://eudr.naturexpress.in/passport/demo

Voor partijen die via Rotterdam worden opgesplitst (Y188 / Y196), vindt u hier onze Re-Export Desk:
https://eudr.naturexpress.in/re-export/netherlands

Geen salestalk — als u wilt testen, stuur me gerust een vraag via WhatsApp.

Met vriendelijke groet,
[Your Name]
NatureXpress EUDR | WhatsApp: +91 80771 70715
```

---

## 4. Vendor Right-of-Reply Email (Send BEFORE Sharing Benchmark Publicly)

Send to: **osapiens, VERSO, Coolset, LiveEO, TRST01Chain, Tilkal**.

**Subject:** `Quick fact-check before we publish our open EUDR Dirty GPS Benchmark`

```text
Hi [Name / Team],

We built an open, synthetic 10-plot Indian coffee GeoJSON dataset with planted EUDR defects (swapped lat/lon, >4 ha points, bow-tie polygons, duplicates, low-precision coordinates):
https://eudr.naturexpress.in/research/dirty-gps-test

In our competitive summary table, we intentionally marked [Company] as "Not independently tested" on the Dirty GPS file rather than guessing or inventing a score.

Could you reply with:
1. Any correction to the strength / limitation / pricing summary we wrote for [Company]?
2. Optional: your platform's test output on the 10 synthetic plots if you'd like it listed?

We're happy to update the public table within 24 hours of receiving verifiable details.

Best regards,
[Your Name]
NatureXpress EUDR | +91 80771 70715
```

---

## 5. How to Run the 600-Response AI Visibility Benchmark

1. Quick smoke test (5 prompts × 1 run on Gemini using your existing `.env.local`):
   ```bash
   node scripts/run-ai-benchmark.mjs --limit=5 --runs=1
   ```
2. Full Gemini baseline (50 prompts × 3 runs = 150 responses):
   ```bash
   node scripts/run-ai-benchmark.mjs --limit=50 --runs=3
   ```
3. For ChatGPT / Claude / Perplexity: use the **1-click Copy button** on `https://eudr.naturexpress.in/research/ai-visibility-index` (or download the CSV) and log raw responses + citations separately.
4. Keep **only real logged counts** on the public page — never invent numbers.

---

## 6. Simple 30-Day Execution Cadence (Kill-or-Double-Down)
* **Week 1:** Send 15 DE + 15 IT emails. Track replies & WhatsApp clicks.
* **Week 2:** Send remaining 10 DE + 10 IT + 10 NL emails. Double down on whichever country replies first.
* **Week 3:** Email the 6 vendors the right-of-reply note above.
* **Week 4:** Run the Gemini benchmark script, log any ChatGPT/Claude/Perplexity results, and publish verified updates.
