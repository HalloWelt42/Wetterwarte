"""Radar-Endpunkte: Frame-Liste (Metadaten) + einzelne gerenderte PNG-Kacheln.

Das eigentliche Holen/Dekodieren/Rendern der RADOLAN-Daten steckt im Provider;
hier wird nur ausgeliefert und gecacht. Optional wird das DB-Archiv (historische
gemessene Frames) vorangestellt, damit der Abspieler weiter zurueckblaettern kann.
"""

from datetime import datetime, timedelta

from fastapi import APIRouter, Body, HTTPException, Query, Response

from .. import radar_archiv
from ..providers import radar
from ..schemas.envelope import wrap

router = APIRouter(prefix="/radar", tags=["radar"])


@router.get("/rahmen")
async def rahmen(stunden: int | None = Query(None, ge=1, description="Archiv höchstens so weit zurück; ohne Angabe ganz")) -> dict:
    """Geordnete Radar-Frames (Archiv + gemessen + Vorhersage) samt Bild-Eckkoordinaten. `archiv_stunden` nennt, wie weit
    das Archiv zurückreicht (0 = aus)."""
    try:
        await radar.aktualisiere()
    except Exception:
        pass  # bei Abruffehler den zuletzt bekannten Stand liefern
    r = {**radar.rahmen(), "archiv_stunden": 0}
    try:
        conf = await radar_archiv.einstellungen()
        gemessen = [f for f in r["frames"] if f["art"] == "gemessen"]
        if conf["aktiv"] and gemessen:
            bezug = max(datetime.fromisoformat(f["zeit"]) for f in gemessen)
            ab = bezug - timedelta(hours=stunden) if stunden else None
            r["archiv_stunden"] = conf["stunden"]
            r["frames"] = ergaenze(r["frames"], await radar_archiv.frames_vor(bezug, ab), bezug)
    except Exception:
        pass
    return wrap(r)


def ergaenze(frames: list[dict], archiv: list[dict], bezug: datetime) -> list[dict]:
    """Archivbilder einordnen, die in der Liste noch fehlen; die Liste bleibt nach der Zeit geordnet."""
    da = {f["id"] for f in frames}
    dazu = [
        {"id": a["id"], "zeit": a["zeit"].isoformat(), "offset": round((a["zeit"] - bezug).total_seconds() / 60), "art": "gemessen"}
        for a in archiv
        if a["id"] not in da
    ]
    return sorted(dazu + frames, key=lambda f: f["offset"])


@router.get("/archiv")
async def archiv_status() -> dict:
    """Status des Radar-Archivs: aktiv, Aufbewahrungsdauer, Anzahl, Zeitraum, Speicher."""
    conf = await radar_archiv.einstellungen()
    stat = await radar_archiv.statistik()
    return wrap({**conf, **stat})


@router.put("/archiv")
async def archiv_setzen(aktiv: bool = Body(...), stunden: int = Body(24)) -> dict:
    """Radar-Archiv ein-/ausschalten und die Aufbewahrungsdauer (Stunden) setzen."""
    await radar_archiv.setze(aktiv, stunden)
    conf = await radar_archiv.einstellungen()
    stat = await radar_archiv.statistik()
    return wrap({**conf, **stat})


@router.get("/bild/{fid}.png")
async def bild(fid: str) -> Response:
    """Eine gerenderte Radar-Kachel als PNG (Live-Cache, sonst aus dem Archiv)."""
    png = radar.bild(fid)
    if png is None:
        png = await radar_archiv.bild(fid)
    if png is None:
        raise HTTPException(status_code=404, detail="Frame nicht vorhanden")
    return Response(content=png, media_type="image/png", headers={"Cache-Control": "public, max-age=300"})
