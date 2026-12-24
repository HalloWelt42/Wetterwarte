"""Klima eines Orts und der Vergleich mit der eigenen Aufzeichnung.

Verglichen werden immer dieselben Tage: Fehlt in der Aufzeichnung eine Woche, fehlt sie auch im üblichen Wert. Es
zählen nur vollständige Tage in Ortszeit, der laufende also nicht."""

import json
from collections.abc import Iterable
from datetime import date, timedelta

from sqlalchemy import Date, cast, distinct, func, select

from .db import SessionLocal
from .messgroessen import MESSGROESSEN
from .models.klima import KlimaNormale
from .models.messwert import Messwert
from .models.ort import Ort
from .providers import klima
from .schemas.klima import Klimavergleich, Paar, Vergleichsmonat, Vergleichstag
from .zeit import jetzt, zone

HALTBAR = timedelta(days=30)
ZEITRAUM_TAGE = 365
MONATE = 12
# So viele Stunden eines Tags müssen belegt sein, sonst verfälscht die Lücke das Tagesmittel
STUNDEN_JE_TAG = 20
# Ein früherer Monat mit nur wenigen Tagen sagt nichts über den Monat; der neueste zählt immer
TAGE_JE_MONAT = 7

Tageswerte = dict[date, float]


async def normalen(o: Ort) -> dict:
    """Klimawerte des Orts, höchstens 30 Tage alt; ist das Archiv nicht erreichbar, die gespeicherten."""
    async with SessionLocal() as session:
        zeile = await session.get(KlimaNormale, o.slug)
    gespeichert = json.loads(zeile.daten) if zeile else None
    if zeile and "tage" in gespeichert and jetzt() - zeile.stand < HALTBAR:
        return gespeichert
    try:
        daten = await klima.normalen(o.lat, o.lon)
    except Exception:
        if gespeichert is None:
            raise
        return gespeichert
    async with SessionLocal() as session:
        await session.merge(KlimaNormale(ort=o.slug, daten=json.dumps(daten), stand=jetzt()))
        await session.commit()
    return daten


async def tageswerte(o: Ort, variable: str, seit: date, vor: date) -> Tageswerte:
    """Vollständige Tage der Aufzeichnung in Ortszeit: Mittel, bei Mengen die Summe."""
    tz = zone(o.zeitzone).key
    ortszeit = func.timezone(tz, Messwert.zeit)
    tag = cast(ortszeit, Date).label("tag")
    verdichtet = func.sum(Messwert.wert) if MESSGROESSEN[variable].menge else func.avg(Messwert.wert)
    stmt = (
        select(tag, verdichtet)
        .where(
            Messwert.ort == o.slug,
            Messwert.variable == variable,
            # Grob über den Index, genau über den Tag am Ort
            Messwert.zeit >= jetzt() - timedelta(days=(jetzt().date() - seit).days + 2),
            tag >= seit,
            tag < vor,
        )
        .group_by(tag)
        .having(func.count(distinct(func.extract("hour", ortszeit))) >= STUNDEN_JE_TAG)
    )
    async with SessionLocal() as session:
        return {t: float(w) for t, w in (await session.execute(stmt)).all()}


def _paar(werte: Tageswerte, tage: Iterable[date], ueblich: dict[date, float], menge: bool, mindestens: int) -> Paar | None:
    belegt = [t for t in tage if t in werte]
    if len(belegt) < mindestens:
        return None
    teiler = 1 if menge else len(belegt)
    return Paar(ist=round(sum(werte[t] for t in belegt) / teiler, 2), ueblich=round(sum(ueblich[t] for t in belegt) / teiler, 2))


def vergleiche(normal: dict, temperatur: Tageswerte, regen: Tageswerte) -> Klimavergleich:
    """normal: Klimawerte mit "tage", je Tag im Schaltjahr [Mittel, unten, oben, Regen]."""
    alle = sorted(temperatur.keys() | regen.keys())
    if not alle:
        return Klimavergleich(von=normal["von"], bis=normal["bis"], monate=[], tage=[])
    reihe = [alle[0] + timedelta(days=i) for i in range((alle[-1] - alle[0]).days + 1)]
    klimatag = {t: normal["tage"][klima.tag_im_schaltjahr(t)] for t in reihe}
    ueblich_temp = {t: k[0] for t, k in klimatag.items()}
    ueblich_regen = {t: k[3] for t, k in klimatag.items()}

    monate = []
    neuester = (alle[-1].year, alle[-1].month)
    for jahr, monat in sorted({(t.year, t.month) for t in alle}):
        tage = [t for t in alle if (t.year, t.month) == (jahr, monat)]
        mindestens = 1 if (jahr, monat) == neuester else TAGE_JE_MONAT
        temp = _paar(temperatur, tage, ueblich_temp, False, mindestens)
        mm = _paar(regen, tage, ueblich_regen, True, mindestens)
        if temp or mm:
            monate.append(Vergleichsmonat(jahr=jahr, monat=monat, temperatur=temp, regen=mm))
    ab = min(temperatur, default=None)
    return Klimavergleich(
        von=normal["von"],
        bis=normal["bis"],
        monate=monate[-MONATE:],
        tage=[
            Vergleichstag(datum=t, wert=round(temperatur[t], 1) if t in temperatur else None, ueblich=k[0], unten=k[1], oben=k[2])
            for t, k in klimatag.items()
            if ab and ab <= t <= max(temperatur)
        ],
    )


async def vergleich(o: Ort) -> Klimavergleich | None:
    """None, wenn das Klimaarchiv keine Tageswerte liefert (nur alte gespeicherte Monatswerte vorhanden)."""
    normal = await normalen(o)
    if "tage" not in normal:
        return None
    heute = jetzt().astimezone(zone(o.zeitzone)).date()
    seit = heute - timedelta(days=ZEITRAUM_TAGE)
    return vergleiche(normal, await tageswerte(o, "temperatur", seit, heute), await tageswerte(o, "niederschlag", seit, heute))
