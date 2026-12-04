"""Blitze: Zählen und Beschriften zum Zeitpunkt der Anfrage, nicht zum Zeitpunkt des Abrufs (HELF-333).

Die Rohwerte liegen bis zu zehn Minuten im Zwischenspeicher; vorher stand dann "vor 0 Min" an einem Einschlag, der
schon neun Minuten alt war, und die Zahl der letzten Stunde enthielt Einschläge von vor 70 Minuten."""

from wetterwarte.providers import blitze

MIN = 60_000
JETZT = 1_800_000_000_000.0


def _roh(*alter_min: float) -> dict:
    return {"einschlaege": [{"km": 5.0 + i, "grad": 90, "zeit": JETZT - a * MIN} for i, a in enumerate(alter_min)]}


def test_beschriftung_zum_zeitpunkt_der_anfrage():
    roh = _roh(0)
    d = blitze.darstellung(roh, JETZT + 9 * MIN)
    assert d["liste"][0]["zeit"] == "vor 9 Min"
    assert d["liste"][0]["distanz"] == "5 km O"


def test_anzahl_ohne_einschlaege_aelter_als_eine_stunde():
    roh = _roh(5, 55, 59)
    assert blitze.darstellung(roh, JETZT)["anzahl"] == 3
    # zehn Minuten später sind zwei davon älter als eine Stunde
    assert blitze.darstellung(roh, JETZT + 10 * MIN)["anzahl"] == 1


def test_aktuelle_mit_fenster():
    roh = _roh(10, 25, 40)
    assert [e["km"] for e in blitze.aktuelle(roh, JETZT, 30 * MIN)] == [5.0, 6.0]


def test_alte_zwischenspeicher_form_bleibt_lesbar():
    # Vor HELF-333 lagen zusätzlich anzahl und liste im Zwischenspeicher; gezählt wird nur noch aus den Rohwerten
    roh = {"anzahl": 99, "liste": [], **_roh(1)}
    assert blitze.darstellung(roh, JETZT)["anzahl"] == 1
