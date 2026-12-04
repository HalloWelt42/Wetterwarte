"""Live-Blitze vom lokal gehosteten lightningmap-Dienst (Blitzortung.org)."""

import math
import time

import httpx

from ..config import settings

_RICHTUNGEN = ["N", "NO", "O", "SO", "S", "SW", "W", "NW"]


def _distanz_km(la1: float, lo1: float, la2: float, lo2: float) -> float:
    r = 6371
    p1, p2 = math.radians(la1), math.radians(la2)
    dp = math.radians(la2 - la1)
    dl = math.radians(lo2 - lo1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return r * 2 * math.asin(math.sqrt(a))


def _peilung(la1: float, lo1: float, la2: float, lo2: float) -> float:
    """Richtung vom Ort zum Einschlag in Grad (0 = Nord, im Uhrzeigersinn)."""
    dlon = math.radians(lo2 - lo1)
    y = math.sin(dlon) * math.cos(math.radians(la2))
    x = math.cos(math.radians(la1)) * math.sin(math.radians(la2)) - math.sin(math.radians(la1)) * math.cos(
        math.radians(la2)
    ) * math.cos(dlon)
    return (math.degrees(math.atan2(y, x)) + 360) % 360


def richtung(grad: float) -> str:
    return _RICHTUNGEN[round(grad / 45) % 8]


# Einschläge der letzten Stunde im Umkreis von 140 km; mehr kommen dort praktisch nie vor.
_GRENZE = 3000
UMKREIS_KM = 140
STUNDE_MS = 3_600_000


async def hole(lat: float, lon: float) -> dict:
    """Rohwerte der Einschläge der letzten Stunde im Umkreis: Abstand, Peilung und Zeit, neueste zuerst.

    Abgefragt wird ein Rechteck um den Ort; seine Ecken liegen weiter weg als der Umkreis und zählen nicht mit.
    Zählen und Beschriften ("vor 3 Min") geschieht erst beim Ausliefern in `darstellung`, weil die Rohwerte bis
    zu zehn Minuten im Zwischenspeicher liegen."""
    d = 1.3
    params = {"north": lat + d, "south": lat - d, "east": lon + d * 1.6, "west": lon - d * 1.6, "limit": _GRENZE}
    # trust_env=False: keine Proxy-Umleitung fuer den lokalen Pi-Dienst (LAN).
    async with httpx.AsyncClient(timeout=10, trust_env=False) as client:
        antwort = await client.get(f"{settings.lightning_base}/api/strikes", params=params)
        antwort.raise_for_status()
        strikes = antwort.json().get("strikes", [])

    jetzt_ms = time.time() * 1000
    einschlaege = []
    for s in sorted(strikes, key=lambda x: -x.get("t", 0)):
        t = s.get("t", 0)
        if jetzt_ms - t > STUNDE_MS:
            continue
        km = _distanz_km(lat, lon, s["lat"], s["lon"])
        if km > UMKREIS_KM:
            continue
        einschlaege.append({"km": round(km, 1), "grad": round(_peilung(lat, lon, s["lat"], s["lon"])), "zeit": t})
    return {"einschlaege": einschlaege}


def aktuelle(roh: dict, jetzt_ms: float, fenster_ms: float = STUNDE_MS) -> list[dict]:
    """Einschläge, die zum Zeitpunkt jetzt_ms höchstens fenster_ms alt sind (neueste zuerst)."""
    return [e for e in roh.get("einschlaege") or [] if 0 <= jetzt_ms - e["zeit"] <= fenster_ms]


def darstellung(roh: dict, jetzt_ms: float) -> dict:
    """Desktop-Form zum Zeitpunkt der Anfrage: Anzahl der letzten Stunde, die drei neuesten als Text, alle Rohwerte."""
    einschlaege = aktuelle(roh, jetzt_ms)
    liste = [
        {
            "zeit": f"vor {max(0, round((jetzt_ms - e['zeit']) / 60_000))} Min",
            "distanz": f"{round(e['km'])} km {richtung(e['grad'])}",
        }
        for e in einschlaege[:3]
    ]
    return {"anzahl": len(einschlaege), "liste": liste, "einschlaege": einschlaege}
