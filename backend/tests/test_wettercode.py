"""Wettercode der Anzeige: Niederschlag, der nicht fällt, wird zur Bewölkung (HELF-333)."""

import json
from pathlib import Path

from wetterwarte import kompakt
from wetterwarte.bereiche import Ergebnis
from wetterwarte.providers import openmeteo
from wetterwarte.wettercode import anzeige_code, bewoelkung_code

from .test_kompakt import _fehlt, _ok, _ort

DATEN = Path(__file__).parent / "daten"


def test_niesel_ohne_niederschlag_zeigt_bewoelkung():
    # Leipzig am 04.12.2026: Code 51 bei 0,0 mm und 100 % Bewölkung
    assert anzeige_code(51, 0.0, 100.0) == 3


def test_echter_niederschlag_bleibt():
    assert anzeige_code(61, 0.4, 100.0) == 61
    assert anzeige_code(71, 0.1, 90.0) == 71


def test_gewitter_und_nebel_bleiben():
    assert anzeige_code(95, 0.0, 80.0) == 95
    assert anzeige_code(45, 0.0, 100.0) == 45


def test_ohne_mengenangabe_bleibt_der_code():
    assert anzeige_code(61, None, 20.0) == 61


def test_bewoelkung_nach_achteln():
    assert [bewoelkung_code(p) for p in (0, 20, 50, 70, 100)] == [0, 1, 2, 3, 3]
    assert bewoelkung_code(None) == 3


def _trocken_mit_niesel() -> dict:
    roh = json.loads((DATEN / "openmeteo_koeln.json").read_text())
    h, d = roh["hourly"], roh["daily"]
    i = openmeteo.jetzt_index(h["time"], roh["current"]["time"])
    roh["current"].update(weather_code=51, precipitation=0.0, cloud_cover=100)
    h["weather_code"][i], h["precipitation"][i], h["cloud_cover"][i] = 51, 0.0, 100
    d["weather_code"][0], d["precipitation_sum"][0] = 61, 0.0
    d["cloud_cover_mean"] = [60] * len(d["time"])
    return roh


def test_telefon_und_desktop_zeigen_dasselbe():
    roh = _trocken_mit_niesel()
    k = kompakt.baue(_ort(), _ok(roh), _ok([]), _fehlt(), _fehlt(), _fehlt(), Ergebnis(None, "ok", None))
    assert k.jetzt is not None and k.jetzt.code == 3
    assert k.stunden[k.jetzt_index].code == 3
    assert k.tage[0].code == 2  # 60 % im Tagesmittel: wolkig
    desktop = openmeteo.darstellung(roh, "Köln", "NRW", 50.9, 7.0)
    assert desktop["aktuell"]["weatherCode"] == 3 and desktop["aktuell"]["zustandText"] == "Bedeckt"
    assert desktop["stunden"][0]["icon"] in ("overcast-day", "overcast")
