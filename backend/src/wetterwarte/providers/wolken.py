"""Wolkenbilder des europäischen Wettersatelliten (Meteosat, Infrarot 10,5 µm): alle 10 Minuten ein Bild, auch nachts.

Quelle ist der offene Kartendienst von EUMETSAT, ohne Schlüssel. Geholt wird je Zeitpunkt ein Graubild für ganz Europa
in Web-Mercator. Daraus entstehen
- das Bild für die Karten: Wolken weiß, wolkenfreie Stellen durchsichtig,
- kleine Ausschnitte um einen Ort für die Kacheln, auf Wunsch gleich mit dem Regenradar darüber.

Die letzten drei Stunden liegen im Speicher. Eine eigene Schleife hält sie frisch (WOLKEN_TAKT_S), damit der Film beim
Öffnen vollständig ist; Anfragen warten nie auf den Satelliten.
"""

import asyncio
import io
import logging
import math
import re
import time
from collections import OrderedDict
from datetime import datetime, timedelta, timezone

import httpx
from PIL import Image

from ..config import settings
from . import radar

log = logging.getLogger(__name__)

EBENE = "mtg_fd:ir105_hrfi"
SCHRITT = timedelta(minutes=10)
RUECKBLICK = timedelta(hours=3)
GLEICHZEITIG = 3

# Europa: West, Süd, Ost, Nord. Die Auflösung entspricht der des Satelliten über Mitteleuropa.
WEST, SUED, OST, NORD = -14.0, 35.0, 32.0, 62.0
BREITE = 2048
_ERDRADIUS = 6378137.0
_WELT_PX = 256  # Kantenlänge der Welt bei Zoom 0


def _mx(lon: float) -> float:
    return math.radians(lon) * _ERDRADIUS


def _my(lat: float) -> float:
    return math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) * _ERDRADIUS


BOX = (_mx(WEST), _my(SUED), _mx(OST), _my(NORD))
HOEHE = round(BREITE * (BOX[3] - BOX[1]) / (BOX[2] - BOX[0]))
# Ecken wie beim Radar: oben links, oben rechts, unten rechts, unten links
COORDS = [[WEST, NORD], [OST, NORD], [OST, SUED], [WEST, SUED]]

# Helligkeit im Infrarotbild (kalt = hell = hohe Wolke) zu Deckkraft: darunter ist es Boden oder Meer.
_KLAR, _SPANNE, _BOGEN = 84, 104, 0.85
_DICHTE = [max(0.0, min(1.0, (i - _KLAR) / _SPANNE)) ** _BOGEN for i in range(256)]
_DECKUNG = [round(255 * d) for d in _DICHTE]
_WEISS = [min(255, 200 + int(55 * d)) for d in _DICHTE]
_GUETE = 50

_grau: dict[datetime, bytes] = {}  # Zeitpunkt -> Graubild (JPEG, wie geliefert)
_karten: dict[datetime, bytes] = {}  # Zeitpunkt -> Bild für die Karten (WebP)
_ausschnitte: OrderedDict[tuple, bytes] = OrderedDict()
_AUSSCHNITTE_MAX = 600


def kennung(zeit: datetime) -> str:
    return f"w-{zeit:%Y%m%d%H%M}"


def _zeit(fid: str) -> datetime | None:
    try:
        return datetime.strptime(fid, "w-%Y%m%d%H%M").replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def neueste_zeit(faehigkeiten: str) -> datetime | None:
    """Zeitpunkt des neuesten Bilds aus der Dienstbeschreibung. Nur bis dahin fragen: für spätere Zeiten liefert der
    Dienst stillschweigend das letzte Bild noch einmal."""
    treffer = re.search(r'<Dimension name="time"[^>]*\bdefault="([^"]+)"', faehigkeiten)
    return datetime.fromisoformat(treffer.group(1).replace("Z", "+00:00")) if treffer else None


def fehlende(neuest: datetime, vorhanden: set[datetime]) -> list[datetime]:
    """Zeitpunkte der letzten drei Stunden, die noch fehlen, die neuesten zuerst."""
    alle = [neuest - SCHRITT * i for i in range(int(RUECKBLICK / SCHRITT) + 1)]
    return [z for z in alle if z not in vorhanden]


def _wolken(grau: Image.Image) -> Image.Image:
    weiss = grau.point(_WEISS)
    return Image.merge("RGBA", (weiss, weiss, weiss, grau.point(_DECKUNG)))


def _webp(bild: Image.Image) -> bytes:
    puffer = io.BytesIO()
    bild.save(puffer, "WEBP", quality=_GUETE, alpha_quality=_GUETE, method=4)
    return puffer.getvalue()


def _kartenbild(jpeg: bytes) -> bytes:
    return _webp(_wolken(Image.open(io.BytesIO(jpeg)).convert("L")))


async def _hole(client: httpx.AsyncClient, zeit: datetime) -> None:
    antwort = await client.get(
        f"{settings.eumetsat_base}/wms",
        params={
            "service": "WMS", "version": "1.3.0", "request": "GetMap", "crs": "EPSG:3857", "styles": "",
            "layers": EBENE, "format": "image/jpeg", "width": BREITE, "height": HOEHE,
            "bbox": ",".join(f"{w:.0f}" for w in BOX), "time": f"{zeit:%Y-%m-%dT%H:%M:%S.000Z}",
        },
    )
    antwort.raise_for_status()
    if not antwort.headers.get("content-type", "").startswith("image/"):
        raise ValueError("statt eines Bilds kam eine Fehlermeldung")  # der Dienst meldet Fehler mit Status 200
    karte = await asyncio.to_thread(_kartenbild, antwort.content)
    _grau[zeit], _karten[zeit] = antwort.content, karte


async def aktualisiere() -> None:
    """Fehlende Bilder der letzten drei Stunden holen, ältere vergessen."""
    async with httpx.AsyncClient(timeout=60) as client:
        ebene = EBENE.replace(":", "/")
        beschreibung = await client.get(
            f"{settings.eumetsat_base}/{ebene}/wms", params={"service": "WMS", "version": "1.3.0", "request": "GetCapabilities"}
        )
        beschreibung.raise_for_status()
        neuest = neueste_zeit(beschreibung.text)
        if neuest is None:
            raise ValueError("die Dienstbeschreibung nennt keinen Zeitpunkt")
        zugleich = asyncio.Semaphore(GLEICHZEITIG)

        async def eins(zeit: datetime) -> None:
            async with zugleich:
                try:
                    await _hole(client, zeit)
                except Exception as fehler:  # ein fehlendes Bild hält die übrigen nicht auf, der nächste Lauf holt es
                    log.warning("Wolkenbild %s fehlt: %s", zeit.isoformat(), fehler)

        await asyncio.gather(*(eins(z) for z in fehlende(neuest, set(_karten))))
    for zeit in [z for z in _karten if z < neuest - RUECKBLICK]:
        del _karten[zeit], _grau[zeit]


def rahmen() -> dict:
    zeiten = sorted(_karten)
    return {
        "coords": COORDS,
        "stand": zeiten[-1].isoformat() if zeiten else None,
        "frames": [{"id": kennung(z), "zeit": z.isoformat()} for z in zeiten],
    }


def bild(fid: str) -> bytes | None:
    zeit = _zeit(fid)
    return _karten.get(zeit) if zeit else None


def _feld(lon: float, lat: float, zoom: float, breite: int, hoehe: int) -> tuple[float, float, float, float]:
    """Mercator-Grenzen eines Ausschnitts um einen Ort: links, oben, rechts, unten."""
    meter = 2 * math.pi * _ERDRADIUS / (_WELT_PX * 2**zoom)
    x, y = _mx(lon), _my(lat)
    return x - breite / 2 * meter, y + hoehe / 2 * meter, x + breite / 2 * meter, y - hoehe / 2 * meter


def _schnitt(quelle: Image.Image, coords: list, feld: tuple, groesse: tuple[int, int]) -> Image.Image:
    """Den Ausschnitt `feld` aus einem Mercator-Bild mit den Ecken `coords`; außerhalb durchsichtig oder schwarz."""
    links, oben = _mx(coords[0][0]), _my(coords[0][1])
    je_x = quelle.width / (_mx(coords[2][0]) - links)
    je_y = quelle.height / (oben - _my(coords[2][1]))
    ecken = ((feld[0] - links) * je_x, (oben - feld[1]) * je_y, (feld[2] - links) * je_x, (oben - feld[3]) * je_y)
    return quelle.transform(groesse, Image.Transform.EXTENT, ecken, Image.Resampling.BICUBIC)


def _zeichne(jpeg: bytes | None, regen: bytes | None, feld: tuple, groesse: tuple[int, int]) -> bytes:
    ergebnis = Image.new("RGBA", groesse, (0, 0, 0, 0))
    if jpeg:
        ergebnis.alpha_composite(_wolken(_schnitt(Image.open(io.BytesIO(jpeg)).convert("L"), COORDS, feld, groesse)))
    if regen:
        ergebnis.alpha_composite(_schnitt(Image.open(io.BytesIO(regen)).convert("RGBA"), radar.COORDS, feld, groesse))
    return _webp(ergebnis)


async def ausschnitt(
    fid: str, regen_id: str | None, regen: bytes | None, *, lon: float, lat: float, zoom: float, breite: int, hoehe: int, dichte: int
) -> bytes | None:
    """Ausschnitt um einen Ort in `breite` mal `hoehe` Punkten, `dichte` Bildpunkte je Punkt; None ohne Wolkenbild."""
    zeit = _zeit(fid)
    jpeg = _grau.get(zeit) if zeit else None
    if jpeg is None:
        return None
    schluessel = (fid, regen_id, round(lon, 3), round(lat, 3), zoom, breite, hoehe, dichte)
    if schluessel in _ausschnitte:
        _ausschnitte.move_to_end(schluessel)
        return _ausschnitte[schluessel]
    feld = _feld(lon, lat, zoom, breite, hoehe)
    fertig = await asyncio.to_thread(_zeichne, jpeg, regen, feld, (breite * dichte, hoehe * dichte))
    _ausschnitte[schluessel] = fertig
    while len(_ausschnitte) > _AUSSCHNITTE_MAX:
        _ausschnitte.popitem(last=False)
    return fertig


async def schleife() -> None:
    if settings.wolken_takt_s <= 0:
        log.info("Wolkenbilder abgeschaltet (WOLKEN_TAKT_S=0)")
        return
    while True:
        beginn = time.monotonic()
        for name, lauf in (("Wolkenbilder", aktualisiere), ("Regenbilder zu den Wolken", radar.halte_rueckblick)):
            try:
                await lauf()
            except Exception as fehler:
                log.warning("%s nicht geholt: %s", name, fehler)
        await asyncio.sleep(max(10.0, settings.wolken_takt_s - (time.monotonic() - beginn)))
