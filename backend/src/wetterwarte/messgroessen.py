"""Die aufgezeichneten Messgrößen an genau einer Stelle: Namen, Einheit und woher der Wert kommt."""

from dataclasses import dataclass
from typing import Literal


@dataclass(frozen=True)
class Messgroesse:
    name: str
    kurz: str
    einheit: str
    quelle: Literal["basis", "luft", "regen"]
    # Mengen werden über einen Zeitraum zusammengezählt, alle anderen gemittelt
    menge: bool = False


MESSGROESSEN: dict[str, Messgroesse] = {
    "temperatur": Messgroesse("Temperatur", "Temperatur", "°", "basis"),
    "niederschlag": Messgroesse("Niederschlag", "Niederschlag", " mm", "regen", menge=True),
    "feuchte": Messgroesse("Feuchte", "Feuchte", " %", "basis"),
    "wind": Messgroesse("Wind", "Wind", " km/h", "basis"),
    "druck": Messgroesse("Luftdruck", "Druck", " hPa", "basis"),
    "aqi": Messgroesse("Luftgüte", "Luftgüte (AQI)", "", "luft"),
    "pm2_5": Messgroesse("Feinstaub PM2,5", "PM2,5", " µg/m³", "luft"),
    "pm10": Messgroesse("Feinstaub PM10", "PM10", " µg/m³", "luft"),
    "o3": Messgroesse("Ozon", "Ozon", " µg/m³", "luft"),
    "no2": Messgroesse("Stickstoffdioxid", "NO₂", " µg/m³", "luft"),
}


def aus_quelle(quelle: str) -> set[str]:
    return {name for name, g in MESSGROESSEN.items() if g.quelle == quelle}
