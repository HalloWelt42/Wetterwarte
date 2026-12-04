# Aufräum-Log (gesammelt)

Damit wir Dinge nicht mehrfach anfassen: hier wird notiert, was beim nächsten bewussten Aufräum-Durchgang erledigt
wird. Nichts davon ist ein Fehler, es ist nur noch nicht dran.

## Erledigt in HELF-333 (04.12.2026)

- Tote CSS-Klassen aus dem Mockup in `frontend/src/app.css` entfernt (Galerie, Mockup-Leiste, Handy-Rahmen,
  `.app.schmal`, Heatmap, Nutzer-Chip und Verwandte). Dynamisch gesetzte Klassen (`t-frost` bis `t-extrem`,
  `warnstufe-1..4`, Tooltip-Klassen) bleiben.
- Die Desktop-Dialoge teilen ein Gerüst (`lib/Modal.svelte`): Hintergrund-Klick und Escape schließen.
- `routers/archiv.py`: `verlauf` verlangt den Ort (kein fester Vorgabeort mehr).
- `schemas/envelope.py` hat nur noch `wrap()`.

## Offen

- `orte.py`: Docstring und Seed der Demo-Orte genauer beschreiben.
- Die Werkzeuge in `tools/` nutzen den Chrome des Appkerns (`tools/browser.mjs`); er muss neben dem Projekt liegen
  oder in `APPKERN` stehen.
