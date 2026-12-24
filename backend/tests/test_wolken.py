"""Wolkenbilder und Regen-Rückblick, geprüft ohne Netz."""

import io
from datetime import datetime, timedelta, timezone

from PIL import Image

from wetterwarte.providers import radar, wolken
from wetterwarte.routers.radar import ergaenze

ZEIT = datetime(2026, 12, 24, 4, 30, tzinfo=timezone.utc)


def _jpeg(hell: int) -> bytes:
    puffer = io.BytesIO()
    Image.new("L", (wolken.BREITE, wolken.HOEHE), hell).save(puffer, "JPEG")
    return puffer.getvalue()


def test_neueste_zeit_aus_der_dienstbeschreibung() -> None:
    text = '<Dimension name="time" default="2026-12-24T04:30:00Z" units="ISO8601" nearestValue="1">...</Dimension>'
    assert wolken.neueste_zeit(text) == ZEIT
    assert wolken.neueste_zeit("<nichts/>") is None


def test_fehlende_bilder_neueste_zuerst() -> None:
    alle = wolken.fehlende(ZEIT, set())
    assert len(alle) == 19 and alle[0] == ZEIT and alle[-1] == ZEIT - timedelta(hours=3)
    assert wolken.fehlende(ZEIT, set(alle[1:])) == [ZEIT]


def test_klarer_himmel_ist_durchsichtig_und_wolke_deckt() -> None:
    klar = Image.open(io.BytesIO(wolken._kartenbild(_jpeg(60)))).convert("RGBA")
    dicht = Image.open(io.BytesIO(wolken._kartenbild(_jpeg(220)))).convert("RGBA")
    assert klar.getpixel((900, 900))[3] == 0
    assert dicht.getpixel((900, 900))[3] > 245


async def test_ausschnitt_hat_die_groesse_und_die_mitte_auf_dem_ort() -> None:
    lon, lat = 12.14, 51.05
    bild = Image.new("L", (wolken.BREITE, wolken.HOEHE), 40)
    x = int((wolken._mx(lon) - wolken.BOX[0]) / (wolken.BOX[2] - wolken.BOX[0]) * wolken.BREITE)
    y = int((wolken.BOX[3] - wolken._my(lat)) / (wolken.BOX[3] - wolken.BOX[1]) * wolken.HOEHE)
    bild.paste(230, (x - 12, y - 12, x + 12, y + 12))
    puffer = io.BytesIO()
    bild.save(puffer, "JPEG", quality=95)
    wolken._grau[ZEIT] = puffer.getvalue()
    try:
        rufe = {"lon": lon, "lat": lat, "zoom": 6, "breite": 200, "hoehe": 100, "dichte": 2}
        webp = await wolken.ausschnitt(wolken.kennung(ZEIT), None, None, **rufe)
        fertig = Image.open(io.BytesIO(webp)).convert("RGBA")
        assert fertig.size == (400, 200)
        assert fertig.getpixel((200, 100))[3] > 200 and fertig.getpixel((40, 100))[3] < 20
        assert await wolken.ausschnitt("w-209901010000", None, None, **rufe) is None
        assert await wolken.ausschnitt("unsinn", None, None, **rufe) is None
    finally:
        wolken._grau.clear()
        wolken._ausschnitte.clear()


def test_rueckblick_des_radars() -> None:
    zeiten = [f"{ZEIT - timedelta(minutes=5 * i):%y%m%d%H%M}" for i in range(60)]
    wahl = radar.ry_auswahl(zeiten)
    assert wahl == sorted(wahl) and wahl[-1] == zeiten[0]
    assert wahl[-radar.RY_ANZAHL :] == sorted(zeiten)[-radar.RY_ANZAHL :]
    davor = wahl[: -radar.RY_ANZAHL]
    assert all(z.endswith("0") for z in davor) and davor[0] == f"{ZEIT - timedelta(hours=3):%y%m%d%H%M}"
    assert radar.ry_auswahl([]) == []


def test_archivbilder_fuellen_nur_luecken() -> None:
    def frame(minuten: int) -> dict:
        return {"id": f"ry-{minuten}", "zeit": (ZEIT + timedelta(minutes=minuten)).isoformat(), "offset": minuten, "art": "gemessen"}

    archiv = [{"id": f"ry-{m}", "zeit": ZEIT + timedelta(minutes=m)} for m in (-70, -65, -60)]
    fertig = ergaenze([frame(-60), frame(0)], archiv, ZEIT)
    assert [f["offset"] for f in fertig] == [-70, -65, -60, 0]
