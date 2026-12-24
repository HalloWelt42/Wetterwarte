"""Telefon-Antwort aus einer echten Open-Meteo-Antwort (tests/daten) und Beispielbereichen."""

import asyncio
import json
from datetime import UTC, datetime
from pathlib import Path

from wetterwarte import kompakt
from wetterwarte.bereiche import Ergebnis
from wetterwarte.models.ort import Ort
from wetterwarte.routers import kompat

DATEN = Path(__file__).parent / "daten"
JETZT = datetime(2026, 10, 19, 18, 0, tzinfo=UTC)


def _ort() -> Ort:
    return Ort(slug="koeln", name="Köln", region="Nordrhein-Westfalen", land="Deutschland", lat=50.94, lon=6.96, zeitzone="Europe/Berlin")


def _ok(wert):
    return Ergebnis(wert, "ok", JETZT)


def _fehlt():
    return Ergebnis(None, "fehlt", None)


def test_baue_aus_echter_antwort():
    roh = json.loads((DATEN / "openmeteo_koeln.json").read_text())
    k = kompakt.baue(_ort(), _ok(roh), _ok([]), _fehlt(), _fehlt(), _fehlt(), _fehlt())
    assert k.jetzt is not None
    assert k.jetzt.zeit.utcoffset() is not None  # Zeiten mit Versatz
    assert str(k.jetzt.zeit.tzinfo) == "Europe/Berlin"
    # laufende Stunde liegt an jetzt_index, davor höchstens 6 Stunden
    laufend = k.stunden[k.jetzt_index].zeit
    assert laufend <= k.jetzt.zeit < laufend.replace(minute=59, second=59)
    assert k.jetzt_index <= kompakt.ZURUECK_H
    assert len(k.stunden) - k.jetzt_index - 1 <= kompakt.VORAUS_H
    assert len(k.tage) == 7 and k.tage[0].sonnenaufgang is not None
    assert k.regen is not None and len(k.regen.werte) == kompakt.REGEN_SCHRITTE
    # Ausfall bleibt sichtbar: fehlende Bereiche sind null mit Status fehlt, Warnungen leer heißt "keine"
    assert k.warnungen == [] and k.bereiche["warnungen"].status == "ok"
    assert k.blitze is None and k.bereiche["blitze"].status == "fehlt"


def test_warnquelle_fehlt_ist_nicht_keine_warnung():
    k = kompakt.baue(_ort(), _fehlt(), _fehlt(), _fehlt(), _fehlt(), _fehlt(), _fehlt())
    assert k.warnungen is None
    assert k.bereiche["warnungen"].status == "fehlt"
    assert k.jetzt is None and k.stunden == []


def test_regen_beginn_und_ende(monkeypatch):
    monkeypatch.setattr(kompakt, "jetzt", lambda: datetime(2026, 10, 19, 15, 20, tzinfo=UTC))  # 17:20 Ortszeit
    roh = {"current": {"time": "2026-10-19T17:20"}, "minutely_15": {
        "time": [f"2026-10-19T{h:02d}:{m:02d}" for h in (17, 18, 19) for m in (0, 15, 30, 45)],
        "precipitation": [0, 0, 0.1, 0.4, 0.5, 0.2, 0, 0, 0, 0, 0, 0],
    }}
    r = kompakt.regen_kurzfrist(roh, None, "Europe/Berlin")
    # laufende Viertelstunde ist 17:15 (Index 1): trocken, ab 17:30 nass (0,4 mm/h), ab 18:30 trocken
    assert r.beginn_min == 10 and r.ende_min == 70
    assert r.werte[0] == 0 and r.max_mm_h == 2.0


def test_uv_hoechstwert_mit_uhrzeit_fuer_heute():
    roh = json.loads((DATEN / "openmeteo_koeln.json").read_text())
    k = kompakt.baue(_ort(), _ok(roh), _ok([]), _fehlt(), _fehlt(), _fehlt(), _fehlt())
    heute = k.tage[0]
    # Der Abruf deckt den ganzen heutigen Tag ab; im Oktober in Köln gibt es mittags UV über 0.
    assert heute.uv_max_zeit is not None
    assert 9 <= heute.uv_max_zeit.hour <= 16
    assert k.jetzt_index <= kompakt.ZURUECK_H  # die Telefonantwort bleibt bei 6 Stunden zurück


def test_regen_aus_dem_radar_geht_vor(monkeypatch):
    roh = json.loads((DATEN / "openmeteo_koeln.json").read_text())
    monkeypatch.setattr(kompakt, "jetzt", lambda: JETZT)
    # Analyse 17:50 UTC, Schritte alle 5 Minuten; die Schritte bis 18:00 sind vorbei, ab 18:20 regnet es
    werte = [0.0] * 6 + [1.2] * 6 + [0.0] * 13
    nowcast = _ok({"basis": "2026-10-19T17:50:00+00:00", "versatz_min": list(range(0, 125, 5)), "werte": werte})
    k = kompakt.baue(_ort(), _ok(roh), _ok([]), _fehlt(), _fehlt(), _fehlt(), nowcast)
    assert k.regen is not None and k.regen.quelle == "radar" and k.regen.schritt_min == 5
    assert k.regen.beginn_min == 20 and k.regen.ende_min == 50
    assert k.bereiche["nowcast"].status == "ok"


def _mit_radar(monkeypatch, werte):
    monkeypatch.setattr(kompakt, "jetzt", lambda: JETZT)
    roh = json.loads((DATEN / "openmeteo_koeln.json").read_text())
    nowcast = _ok({"basis": JETZT.isoformat(), "versatz_min": list(range(0, 5 * len(werte), 5)), "werte": werte})
    return kompakt.baue(_ort(), _ok(roh), _ok([]), _fehlt(), _fehlt(), _fehlt(), nowcast)


def test_kachel_und_meldung_nennen_denselben_beginn(monkeypatch):
    # In 30 Minuten fallen nur zwei Schritte (zu kurz), der Regen kommt in 80 Minuten: beide sagen 80
    k = _mit_radar(monkeypatch, [0.0] * 6 + [0.5] * 2 + [0.0] * 8 + [0.6] * 9)
    (e,) = [e for e in k.lage if e.art == "niederschlag"]
    assert k.regen.beginn_min == e.vorlauf_min == 80


def test_letzter_schauer_zaehlt_als_regen_jetzt(monkeypatch):
    # Es regnet noch 10 Minuten, der nächste Regen kommt in 80: die Kachel zeigt jetzt, die Meldung das Nächste
    k = _mit_radar(monkeypatch, [0.6] * 2 + [0.0] * 14 + [0.6] * 9)
    (e,) = [e for e in k.lage if e.art == "niederschlag"]
    assert (k.regen.beginn_min, k.regen.ende_min) == (0, 10)
    assert not e.laeuft and e.vorlauf_min == 80


def test_zustand_jetzt_folgt_dem_radar(monkeypatch):
    nass = _mit_radar(monkeypatch, [0.6] * 25)
    trocken = _mit_radar(monkeypatch, [0.0] * 25)
    assert nass.jetzt.code == 61 and trocken.jetzt.code <= 3
    assert nass.stunden[nass.jetzt_index].code == 61  # Spalte "Jetzt" der Stunden


def test_nur_ein_kurzer_schauer(monkeypatch):
    k = _mit_radar(monkeypatch, [0.0] * 6 + [0.5] * 2 + [0.0] * 17)
    assert k.regen.beginn_min is None and k.regen.max_mm_h == 0.5
    assert kompakt.regen_kachel(k.regen)["text"] == "Kaum Regen in den nächsten 2 Stunden"


def test_ohne_radar_zeigt_die_kachel_das_modell():
    roh = json.loads((DATEN / "openmeteo_koeln.json").read_text())
    k = kompakt.baue(_ort(), _ok(roh), _ok([]), _fehlt(), _fehlt(), _fehlt(), _ok(None))
    assert k.regen is not None and k.regen.quelle == "modell"


def test_desktop_und_alte_schnittstelle_zeigen_denselben_zustand_wie_das_telefon(monkeypatch):
    k = _mit_radar(monkeypatch, [0.6] * 25)
    roh = json.loads((DATEN / "openmeteo_koeln.json").read_text())
    nowcast = {"basis": JETZT.isoformat(), "versatz_min": list(range(0, 125, 5)), "werte": [0.6] * 25}

    async def liefert(wert):
        return _ok(wert)

    monkeypatch.setattr(kompakt.wetterdienst, "nowcast", lambda o: liefert(nowcast))
    monkeypatch.setattr(kompakt.wetterdienst, "basis", lambda o: liefert(roh))
    d = asyncio.run(kompakt.darstellung_basis(_ort(), roh))
    assert d["aktuell"]["weatherCode"] == k.jetzt.code == 61 and d["aktuell"]["zustandText"] == "Regen"
    assert d["stunden"][0]["icon"] == d["aktuell"]["icon"]
    assert asyncio.run(kompat._basis(_ort()))["aktuell"] == d["aktuell"]
