"""Wettercode für die Anzeige (HELF-333).

Das Modell meldet manchmal Niesel, Regen oder Schnee, obwohl in derselben Stunde (oder am selben Tag) kein
Niederschlag fällt: "Nieselregen" bei 0,0 mm und 0 % Wahrscheinlichkeit. Für Symbol und Text der Anzeige gilt dann
die Bewölkung. Gewitter und Nebel bleiben, wie sie sind. Ob es jetzt gerade regnet, entscheidet das Radar, wo es
hinreicht (radar_code, HELF-593). Die Lage (lage.py) liest weiter die Rohwerte, weil sie den Code nur zusammen mit
gemessenem Radarniederschlag deutet."""

from .gemeinsam import lies

# Radar in mm/h: ab hier regnet es (gilt auch für die Lage), ab hier mäßig, ab hier stark
NASS_AB = 0.2
_STAERKE = ((10.0, 2), (2.5, 1), (0.0, 0))
_REGEN = (61, 63, 65)
_SCHNEE = (71, 73, 75)
SCHNEE_BIS_GRAD = 1.0  # sieht das Modell keinen Niederschlag, entscheidet die Temperatur zwischen Regen und Schnee

# Unter diesem Wert (mm) fällt nichts; Open-Meteo liefert in Schritten von 0,1 mm
TROCKEN_MM = 0.1


def _niederschlag_codes() -> set[int]:
    return {c for g in lies("wettercodes.json")["gruppen"] if g.get("niederschlag") for c in g["codes"]}


def bewoelkung_code(prozent: float | None) -> int:
    """Bewölkung in Achteln zu WMO 0 bis 3, mit denselben Grenzen wie die Worte der Oberfläche
    (0 wolkenlos, 1 bis 2 heiter, 3 bis 5 wolkig, 6 bis 8 bedeckt). Ohne Angabe: bedeckt, denn das Modell
    rechnete mit Niederschlag."""
    if prozent is None:
        return 3
    achtel = round(prozent / 100 * 8)
    if achtel == 0:
        return 0
    if achtel <= 2:
        return 1
    if achtel <= 5:
        return 2
    return 3


def anzeige_code(code: int, mm: float | None, bewoelkung: float | None) -> int:
    """Code, den Symbol und Text zeigen: Niederschlagscode ohne Niederschlag wird zur Bewölkung.
    Ohne Mengenangabe (mm None) bleibt der Code des Modells."""
    if mm is not None and mm < TROCKEN_MM and code in _niederschlag_codes():
        return bewoelkung_code(bewoelkung)
    return code


def radar_code(code: int, rate: float | None, bewoelkung: float | None, temperatur: float | None) -> int:
    """Zustand jetzt nach dem Radar: Ob gerade etwas fällt, weiß es besser als das Modell. Trocken: aus Regen wird die
    Bewölkung. Nass: aus Wolken oder Nebel wird Regen oder Schnee. Die Art des Niederschlags und Gewitter kommen
    weiter vom Modell. Ohne Radar (rate None) bleibt der Code."""
    if rate is None:
        return code
    if rate < NASS_AB:
        return bewoelkung_code(bewoelkung) if code in _niederschlag_codes() else code
    if code in _niederschlag_codes() or code >= 95:
        return code
    staerke = next(stufe for ab, stufe in _STAERKE if rate >= ab)
    return (_SCHNEE if temperatur is not None and temperatur <= SCHNEE_BIS_GRAD else _REGEN)[staerke]
