"""Aufzeichnungs-Manager: steuert, welche Orte mit welchen Variablen archiviert werden."""

from fastapi import APIRouter, Body
from sqlalchemy import func
from sqlmodel import select

from .. import ortsdienst, recorder
from ..db import SessionLocal
from ..messgroessen import MESSGROESSEN
from ..models.aufzeichnung import AufzeichnungOrt
from ..models.messwert import Messwert
from ..schemas.envelope import wrap

router = APIRouter(prefix="/aufzeichnung", tags=["aufzeichnung"])

@router.get("")
async def liste() -> dict:
    """Alle Orte mit ihrer Aufzeichnungs-Auswahl und der Zahl gespeicherter Werte."""
    async with SessionLocal() as session:
        rows = {r.ort: r for r in (await session.execute(select(AufzeichnungOrt))).scalars().all()}
        anzahl = dict((await session.execute(select(Messwert.ort, func.count()).group_by(Messwert.ort))).all())

    orte = await ortsdienst.alle()
    eintraege = []
    for o in orte:
        r = rows.get(o.slug)
        variablen = [v.strip() for v in r.variablen.split(",") if v.strip()] if r else list(MESSGROESSEN)
        eintraege.append(
            {
                "ort": o.slug,
                "name": o.name,
                "region": o.region,
                "variablen": variablen,
                "aktiv": r.aktiv if r else True,
                "anzahl": int(anzahl.get(o.slug, 0)),
            }
        )
    return wrap(
        {
            "orte": eintraege,
            "verfuegbar": [{"wert": name, "label": g.kurz} for name, g in MESSGROESSEN.items()],
            "takt": {
                "intervall_min": await recorder.intervall_min(),
                "min": recorder.MIN_INTERVALL_MIN,
                "max": recorder.MAX_INTERVALL_MIN,
                "standard": recorder.STD_INTERVALL_MIN,
            },
        }
    )


@router.put("/takt")
async def takt_setzen(koerper: dict = Body(...)) -> dict:
    """Aufzeichnungs-Takt (Minuten zwischen zwei Messpunkten) global setzen."""
    minuten = int(koerper.get("intervall_min", recorder.STD_INTERVALL_MIN))
    return wrap({"intervall_min": await recorder.setze_intervall(minuten)})


@router.put("/{ort}")
async def setze(ort: str, koerper: dict = Body(...)) -> dict:
    """Auswahl fuer einen Ort setzen (aktiv-Schalter und/oder Variablenliste)."""
    variablen = koerper.get("variablen")
    aktiv = koerper.get("aktiv")
    async with SessionLocal() as session:
        r = await session.get(AufzeichnungOrt, ort)
        if r is None:
            r = AufzeichnungOrt(ort=ort)
            session.add(r)
        if variablen is not None:
            r.variablen = ",".join(v for v in variablen if v in MESSGROESSEN)
        if aktiv is not None:
            r.aktiv = bool(aktiv)
        await session.commit()
        await session.refresh(r)
    return wrap({"ort": r.ort, "variablen": [v for v in r.variablen.split(",") if v], "aktiv": r.aktiv})
