"""Klimavergleich und Regenaufzeichnung, geprüft ohne Netz und Datenbank."""

from datetime import UTC, date, datetime, timedelta

import pytest

from wetterwarte import klimavergleich
from wetterwarte.messgroessen import MESSGROESSEN, aus_quelle
from wetterwarte.providers import klima, openmeteo


def _normal(temp: float = 10.0, regen: float = 2.0) -> dict:
    return {"von": 2011, "bis": 2025, "tage": [[temp, temp - 4, temp + 4, regen] for _ in range(366)]}


def _tage(ab: date, werte: list[float]) -> dict[date, float]:
    return {ab + timedelta(days=i): w for i, w in enumerate(werte)}


def test_kalendertag_ist_in_jedem_jahr_derselbe() -> None:
    assert klima.tag_im_schaltjahr(date(2024, 2, 29)) == 59
    assert klima.tag_im_schaltjahr(date(2025, 3, 1)) == klima.tag_im_schaltjahr(date(2024, 3, 1)) == 60
    assert klima.tag_im_schaltjahr(date(2026, 12, 31)) == 365


def test_tagesnormalen_glaetten_und_laufen_ueber_den_jahreswechsel() -> None:
    zeiten = [(date(2023, 1, 1) + timedelta(days=i)).isoformat() for i in range(731)]
    normal = klima.tagesnormalen(zeiten, [5.0] * 730 + [None], [1.5] * 731)
    assert len(normal) == 366 and normal[0] == normal[365] == [5.0, 5.0, 5.0, 1.5]


def test_verglichen_werden_nur_dieselben_tage() -> None:
    # Halber November: auch das übliche Regenmaß zählt nur für diese Tage
    regen = _tage(date(2026, 11, 16), [3.0] * 15 + [0.0] * 5)
    temp = _tage(date(2026, 11, 16), [12.0] * 15 + [7.0] * 5)
    v = klimavergleich.vergleiche(_normal(), temp, regen)
    november, dezember = v.monate
    assert (november.monat, november.regen.ist, november.regen.ueblich) == (11, 45.0, 30.0)
    assert (november.temperatur.ist, november.temperatur.ueblich) == (12.0, 10.0)
    assert (dezember.monat, dezember.temperatur.ist, dezember.regen.ist, dezember.regen.ueblich) == (12, 7.0, 0.0, 10.0)


def test_luecken_bleiben_sichtbar_und_fehlender_regen_ist_keine_null() -> None:
    temp = _tage(date(2026, 12, 1), [1.0, 2.0])
    temp[date(2026, 12, 5)] = 3.0
    v = klimavergleich.vergleiche(_normal(), temp, {})
    assert [t.wert for t in v.tage] == [1.0, 2.0, None, None, 3.0]
    assert v.monate[0].regen is None


def test_frueher_monat_mit_wenigen_tagen_zaehlt_nicht() -> None:
    v = klimavergleich.vergleiche(_normal(), _tage(date(2026, 10, 31), [25.0] + [5.0] * 31), {})
    assert [m.monat for m in v.monate] == [11, 12]


def test_ohne_aufzeichnung_leer() -> None:
    v = klimavergleich.vergleiche(_normal(), {}, {})
    assert v.monate == [] and v.tage == []


def test_hoechstens_zwoelf_monate() -> None:
    v = klimavergleich.vergleiche(_normal(), _tage(date(2025, 12, 10), [1.0] * 375), {})
    assert len(v.monate) == 12 and (v.monate[-1].jahr, v.monate[-1].monat) == (2026, 12)


def test_regenstunden_ohne_vorhersage_und_am_stundenbeginn(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(openmeteo, "jetzt", lambda: datetime(2026, 12, 1, 0, 30, tzinfo=UTC))
    d = {"timezone": "Europe/Berlin", "hourly": {"time": ["2026-12-01T00:00", "2026-12-01T01:00", "2026-12-01T02:00"], "precipitation": [1.2, None, 5.0]}}
    # Mitternacht in Berlin gehört zur letzten Stunde des Novembers, 02:00 liegt noch in der Zukunft
    assert openmeteo.regenstunden(d) == [(datetime(2026, 11, 30, 22, 0, tzinfo=UTC), 1.2)]


def test_messgroessen_haben_genau_eine_quelle() -> None:
    assert aus_quelle("basis") | aus_quelle("luft") | aus_quelle("regen") == set(MESSGROESSEN)
    assert [n for n, g in MESSGROESSEN.items() if g.menge] == ["niederschlag"]
