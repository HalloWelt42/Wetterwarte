"""Antwort von /wetter/klimavergleich/{ort}: eigene Aufzeichnung neben dem Klimamittel derselben Tage."""

from datetime import date

from pydantic import BaseModel


class Paar(BaseModel):
    """Aufgezeichneter Wert und was im Klimamittel üblich ist."""

    ist: float
    ueblich: float


class Vergleichsmonat(BaseModel):
    jahr: int
    monat: int
    temperatur: Paar | None  # Mittel in Grad
    regen: Paar | None  # Summe in mm


class Vergleichstag(BaseModel):
    datum: date
    wert: float | None  # Tagesmittel der Aufzeichnung, None ohne vollständigen Tag
    ueblich: float
    unten: float  # zwischen unten und oben liegen acht von zehn Tagen
    oben: float


class Klimavergleich(BaseModel):
    von: int
    bis: int
    monate: list[Vergleichsmonat]  # höchstens zwölf, der neueste zuletzt; nur Monate mit vollständigen Tagen
    tage: list[Vergleichstag]
