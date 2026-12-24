"""Wolkenbilder des Wettersatelliten: Bildliste, Bilder für die Karten und Ausschnitte um einen Ort für die Kacheln."""

from fastapi import APIRouter, HTTPException, Query, Response

from .. import radar_archiv
from ..providers import radar, wolken
from ..schemas.envelope import wrap

router = APIRouter(prefix="/wolken", tags=["wolken"])

# Ein Bild zu einer Kennung ändert sich nie.
_FEST = {"Cache-Control": "public, max-age=14400, immutable"}


@router.get("/rahmen")
async def rahmen() -> dict:
    """Wolkenbilder der letzten drei Stunden samt Eckkoordinaten; leer, solange noch keins da ist."""
    return wrap(wolken.rahmen())


@router.get("/bild/{fid}.webp")
async def bild(fid: str) -> Response:
    webp = wolken.bild(fid)
    if webp is None:
        raise HTTPException(status_code=404, detail="Wolkenbild nicht vorhanden")
    return Response(content=webp, media_type="image/webp", headers=_FEST)


@router.get("/ausschnitt/{fid}.webp")
async def ausschnitt(
    fid: str,
    lon: float = Query(ge=wolken.WEST, le=wolken.OST),
    lat: float = Query(ge=wolken.SUED, le=wolken.NORD),
    zoom: float = Query(ge=3, le=9),
    b: int = Query(ge=16, le=1200, description="Breite in Punkten"),
    h: int = Query(ge=16, le=1200, description="Höhe in Punkten"),
    dichte: int = Query(1, ge=1, le=2, description="Bildpunkte je Punkt"),
    regen: str | None = Query(None, pattern=r"^r[yv]-[\d-]+$", description="Kennung eines Radarbilds, das darüber liegt"),
) -> Response:
    """Wolken (und Regen) um einen Ort, Mitte genau auf dem Ort, in Web-Mercator der Zoomstufe."""
    png = (radar.bild(regen) or await radar_archiv.bild(regen)) if regen else None
    webp = await wolken.ausschnitt(fid, regen, png, lon=lon, lat=lat, zoom=zoom, breite=b, hoehe=h, dichte=dichte)
    if webp is None:
        raise HTTPException(status_code=404, detail="Wolkenbild nicht vorhanden")
    return Response(content=webp, media_type="image/webp", headers=_FEST)
