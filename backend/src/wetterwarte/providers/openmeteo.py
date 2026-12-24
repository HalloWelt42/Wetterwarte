"""Open-Meteo-Provider: holt echte Wetterdaten und bringt sie in die App-Form.

Die Basis-URL ist konfigurierbar (settings.open_meteo_base). Vorerst der
oeffentliche Dienst; spaeter zeigt sie auf den lokal gespiegelten Dienst - die
Form der Antwort bleibt gleich.
"""

from datetime import UTC, date, datetime, timedelta

import httpx

from ..config import settings
from ..gemeinsam import wetterbild
from ..wettercode import anzeige_code, radar_code
from ..zeit import jetzt, lokal

_WOCHENTAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]
_RICHTUNGEN = ["N", "NO", "O", "SO", "S", "SW", "W", "NW"]


def _himmelsrichtung(grad: float) -> str:
    return _RICHTUNGEN[round(grad / 45) % 8]


def _temp_klasse(t: float) -> str:
    if t < 0:
        return "t-frost"
    if t < 8:
        return "t-kalt"
    if t < 14:
        return "t-kuehl"
    if t < 20:
        return "t-mild"
    if t < 26:
        return "t-warm"
    if t < 32:
        return "t-heiss"
    return "t-extrem"


def _zustand(code: int, tag: bool) -> tuple[str, str]:
    """WMO-Wettercode zu (Meteocon-Name, deutscher Text), aus gemeinsam/wettercodes.json."""
    return wetterbild(code, tag)


def _wert(reihen: dict, name: str, i: int) -> float | None:
    """Wert i einer Reihe der Antwort, None wenn die Reihe fehlt (ältere Zwischenstände) oder leer ist."""
    werte = reihen.get(name) or []
    w = werte[i] if i < len(werte) else None
    return float(w) if isinstance(w, int | float) else None


def code_jetzt(c: dict, h: dict, idx: int, radar_rate: float | None = None) -> int:
    """Wettercode der Anzeige jetzt: fällt weder in der laufenden Viertelstunde noch in der Stunde etwas, die Bewölkung
    (wettercode.anzeige_code); danach entscheidet das Radar, ob es gerade regnet (wettercode.radar_code). Gilt für
    Desktop und Telefon, auch für die laufende Stunde, die dort "jetzt" heißt."""
    mengen = [w for w in (c.get("precipitation"), _wert(h, "precipitation", idx)) if isinstance(w, int | float)]
    code = anzeige_code(int(c["weather_code"]), max(mengen) if mengen else None, c.get("cloud_cover"))
    return radar_code(code, radar_rate, c.get("cloud_cover"), c.get("temperature_2m"))


def jetzt_index(zeiten: list[str], aktuell: str) -> int:
    """Index der Stunde (oder Viertelstunde), in die der aktuelle Zeitpunkt fällt."""
    marke = aktuell[:13]
    for i, t in enumerate(zeiten):
        if t[:13] == marke:
            return i
    return 0


def viertel_index(zeiten: list[str], aktuell: str) -> int:
    """Index der laufenden Viertelstunde: letzter Zeitpunkt, der nicht nach `aktuell` liegt."""
    index = 0
    for i, t in enumerate(zeiten):
        if t <= aktuell:
            index = i
    return index


def _gemessen(zeiten: list[datetime], werte: list[float | None]) -> list[tuple[datetime, float]]:
    """Nur Vergangenes: Die Antwort enthält auch kommende Stunden, und das sind Vorhersagen, keine Messwerte."""
    grenze = jetzt()
    return [(zeit, float(w)) for zeit, w in zip(zeiten, werte, strict=False) if w is not None and zeit <= grenze]


async def historie(lat: float, lon: float, groesse: str = "temperature_2m", tage: int = 30) -> list[tuple[datetime, float]]:
    """Stündliche Werte der letzten `tage` Tage in UTC, für den Nachtrag ins Archiv (höchstens 92 Tage)."""
    params = {
        "latitude": lat,
        "longitude": lon,
        "hourly": groesse,
        "past_days": tage,
        "forecast_days": 1,
        "timezone": "GMT",
    }
    async with httpx.AsyncClient(timeout=30) as client:
        antwort = await client.get(f"{settings.open_meteo_base}/forecast", params=params)
        antwort.raise_for_status()
        h = antwort.json()["hourly"]
    return _gemessen([datetime.fromisoformat(t).replace(tzinfo=UTC) for t in h["time"]], h[groesse])


def regenstunden(d: dict) -> list[tuple[datetime, float]]:
    """Regenmenge der abgeschlossenen Stunden aus dem gemeinsamen Abruf (24 Stunden zurück)."""
    h = d["hourly"]
    return stundenbeginn(_gemessen([lokal(t, d.get("timezone")).astimezone(UTC) for t in h["time"]], h["precipitation"]))


def stundenbeginn(reihe: list[tuple[datetime, float]]) -> list[tuple[datetime, float]]:
    """Mengen stehen in der Quelle am Ende ihrer Stunde. Am Anfang abgelegt zählt Regen kurz vor Mitternacht noch
    zum richtigen Tag und Monat."""
    return [(zeit - timedelta(hours=1), wert) for zeit, wert in reihe]


# Alles, was Desktop, Telefon und Aufzeichnung brauchen, in einem Abruf. Die Zeiten kommen in
# der Ortszeit des Orts (timezone=auto) ohne Versatz; die Zeitzone steht in "timezone".
_STUNDEN = (
    "temperature_2m,apparent_temperature,weather_code,precipitation_probability,precipitation,visibility,"
    "pressure_msl,is_day,wind_speed_10m,wind_gusts_10m,wind_direction_10m,uv_index,relative_humidity_2m,dew_point_2m,cloud_cover"
)
_TAGE = (
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,"
    "sunrise,sunset,daylight_duration,uv_index_max,wind_speed_10m_max,wind_gusts_10m_max,cloud_cover_mean"
)


async def hole(lat: float, lon: float) -> dict:
    """Rohantwort von Open-Meteo (JSON) für einen Ort: aktuell, Stunden (24 h zurück bis 72 h voraus),
    7 Tage, 15-Minuten-Niederschlag für die nächsten 4 Stunden."""
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": (
            "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,"
            "wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,cloud_cover,dew_point_2m,uv_index,is_day,"
            "precipitation"
        ),
        "hourly": _STUNDEN,
        "minutely_15": "precipitation",
        "forecast_minutely_15": 16,
        "daily": _TAGE,
        # auto = Zeiten in der LOKALEN Zeitzone des Ortes, sonst stimmen Sonnenzeiten fuer ferne Orte nicht.
        "timezone": "auto",
        "forecast_days": 7,
        "past_hours": 24,  # der ganze heutige Tag (z. B. für die Uhrzeit des UV-Höchstwerts)
        "forecast_hours": 72,  # Stunden: 24 zurück, 72 voraus (ohne Angabe wären es 16 Tage)
        "wind_speed_unit": "kmh",
    }
    async with httpx.AsyncClient(timeout=15) as client:
        antwort = await client.get(f"{settings.open_meteo_base}/forecast", params=params)
        antwort.raise_for_status()
        return antwort.json()


def messwerte(d: dict) -> dict[str, float]:
    """Aktuelle Werte ungerundet, so wie die Aufzeichnung sie speichert."""
    c = d["current"]
    return {
        "temperatur": float(c["temperature_2m"]),
        "feuchte": float(c["relative_humidity_2m"]),
        "wind": float(c["wind_speed_10m"]),
        "druck": float(c["pressure_msl"]),
    }


async def komplett(lat: float, lon: float, name: str, region: str) -> dict:
    """Anzeigeform für den Desktop und die Kompat-Schicht, direkt von der Quelle."""
    return darstellung(await hole(lat, lon), name, region, lat, lon)


def darstellung(d: dict, name: str, region: str, lat: float, lon: float, radar_rate: float | None = None) -> dict:
    """Rohantwort in die Anzeigeform der Desktop-Kacheln bringen."""
    c = d["current"]
    tag = bool(c["is_day"])
    h = d["hourly"]
    idx = jetzt_index(h["time"], c["time"])
    code = code_jetzt(c, h, idx, radar_rate)
    icon, text = _zustand(code, tag)
    sicht_m = h["visibility"][idx] if h.get("visibility") else None

    aktuell = {
        "temperatur": round(c["temperature_2m"]),
        "tempKlasse": _temp_klasse(c["temperature_2m"]),
        "gefuehlt": round(c["apparent_temperature"]),
        "tageshoch": round(d["daily"]["temperature_2m_max"][0]),
        "zustandText": text,
        "icon": icon,
        "weatherCode": code,
        "feuchte": round(c["relative_humidity_2m"]),
        "wind": round(c["wind_speed_10m"]),
        "windRichtung": _himmelsrichtung(c["wind_direction_10m"]),
        "windGrad": round(c["wind_direction_10m"]),
        "boeen": round(c.get("wind_gusts_10m") or 0),
        "druck": round(c["pressure_msl"]),
        "sicht": round(sicht_m / 1000) if sicht_m is not None else None,
        "taupunkt": round(c["dew_point_2m"]),
        "bewoelkung": round(c["cloud_cover"]),
        "uv": round(c.get("uv_index") or 0),
    }

    stunden = []
    for i in range(idx, min(idx + 18, len(h["time"]))):
        code_h = code if i == idx else anzeige_code(int(h["weather_code"][i]), _wert(h, "precipitation", i), _wert(h, "cloud_cover", i))
        icon_h, _ = _zustand(code_h, bool(h["is_day"][i]))
        druck_h = h.get("pressure_msl")
        stunden.append({
            "zeit": "jetzt" if i == idx else h["time"][i][11:13],
            "icon": icon_h,
            "temp": round(h["temperature_2m"][i]),
            "tempKlasse": _temp_klasse(h["temperature_2m"][i]),
            "regen": h["precipitation_probability"][i] or 0,
            "druck": round(druck_h[i]) if druck_h and druck_h[i] is not None else None,
        })

    dl = d["daily"]
    hoch = [round(x) for x in dl["temperature_2m_max"]]
    tief = [round(x) for x in dl["temperature_2m_min"]]
    woche_max = max(hoch)
    woche_min = min(tief)
    spanne = max(1, woche_max - woche_min)
    tage = []
    for i in range(len(dl["time"])):
        code_t = anzeige_code(int(dl["weather_code"][i]), _wert(dl, "precipitation_sum", i), _wert(dl, "cloud_cover_mean", i))
        icon_t, _ = _zustand(code_t, True)
        dt = date.fromisoformat(dl["time"][i])
        tage.append({
            "kurz": "Heute" if i == 0 else _WOCHENTAGE[dt.weekday()],
            "icon": icon_t,
            "hi": hoch[i],
            "lo": tief[i],
            "regen": dl["precipitation_probability_max"][i] or 0,
            "bandLinks": round((tief[i] - woche_min) / spanne * 100),
            "bandRechts": round((woche_max - hoch[i]) / spanne * 100),
        })

    sonne = {
        "aufgang": dl["sunrise"][0][11:16],
        "untergang": dl["sunset"][0][11:16],
    }

    return {
        "ort": {"name": name, "region": region, "lat": lat, "lon": lon},
        "zeitzone": d.get("timezone", ""),
        "aktuell": aktuell,
        "stunden": stunden,
        "tage": tage,
        "sonne": sonne,
    }


async def zeitzone_fuer(lat: float, lon: float) -> str:
    """IANA-Zeitzone zu Koordinaten (Open-Meteo loest sie via timezone=auto auf).

    Fuer den Backfill der Ortsliste - schlanke Abfrage nur fuer das timezone-Feld.
    """
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m",
        "timezone": "auto",
        "forecast_days": 1,
    }
    async with httpx.AsyncClient(timeout=15) as client:
        antwort = await client.get(f"{settings.open_meteo_base}/forecast", params=params)
        antwort.raise_for_status()
        return antwort.json().get("timezone", "")
