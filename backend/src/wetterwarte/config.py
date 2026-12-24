"""Konfiguration ueber Umgebungsvariablen (pydantic-settings)."""

import json
import os
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# Backend-Wurzel (.../backend) - fuer projektinterne Standard-Pfade (unabh. vom cwd).
_BACKEND = Path(__file__).resolve().parents[2]

# Einzige Quelle der Fassung ist version.json im Projektwurzelverzeichnis; die Oberfläche baut sie beim Bau ein.
# Im Container liegt das Paket in site-packages; dort nennt WETTERWARTE_VERSION_DATEI die mitgebaute Datei
# (backend/Dockerfile).
_VERSIONSDATEI = Path(os.environ.get("WETTERWARTE_VERSION_DATEI") or _BACKEND.parent / "version.json")


def aktuelle_version() -> str:
    """version.json frisch lesen (für /health: die Oberfläche vergleicht ihre eingebaute Fassung damit)."""
    try:
        version = json.loads(_VERSIONSDATEI.read_text(encoding="utf-8")).get("version")
        return version if isinstance(version, str) else "0.0.0"
    except (OSError, ValueError):
        return "0.0.0"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=("../.env", ".env"),
        case_sensitive=False,
        extra="ignore",
    )

    # Als str gehalten, damit der +asyncpg-Treiber im Schema erlaubt ist.
    database_url: str = "postgresql+asyncpg://wetterwarte:wetterwarte@localhost:6152/wetterwarte"
    redis_url: str = "redis://localhost:6153/0"
    app_secret: str = "entwicklung"
    # Fassung des laufenden Prozesses (aus version.json, siehe oben)
    version: str = aktuelle_version()

    # Basis-URL fuer Open-Meteo. Vorerst der oeffentliche Dienst (nutzt fuer
    # Deutschland die DWD-ICON-Modelle); spaeter der lokal gespiegelte Dienst.
    open_meteo_base: str = "https://api.open-meteo.com/v1"
    air_quality_base: str = "https://air-quality-api.open-meteo.com/v1"
    # Ortssuche (Geocoding) - liefert Name, Region, Land und Koordinaten.
    geocoding_base: str = "https://geocoding-api.open-meteo.com/v1"
    # DWD-Warnungen vorerst ueber Bright Sky (DWD-Aufbereitung); spaeter eigener Ingester.
    bright_sky_base: str = "https://api.brightsky.dev"
    # Live-Blitze + Welt-Kacheln vom lokal gehosteten lightningmap-Dienst (LIGHTNING_BASE in der .env).
    lightning_base: str = "http://localhost:8100"
    # Eigener OSM-Vektor-/Raster-Renderdienst (Deutschland) - Backend-API (OSMLOCAL_BASE in der .env).
    osmlocal_base: str = "http://localhost:8120"
    # DWD OpenData: RADOLAN-Radar. RY = gemessene Regenrate (5 min, mm/h, 900x900);
    # RV = RADVOR-Nowcast (Analyse + bis +2 h, mm/h, DE1200). Selbst geholt und gerendert.
    dwd_radar_base: str = "https://opendata.dwd.de/weather/radar"
    # Offener Kartendienst (WMS) von EUMETSAT: Wolkenbilder des Wettersatelliten (providers/wolken.py).
    eumetsat_base: str = "https://view.eumetsat.int/geoserver"
    # DWD GeoServer (WFS): amtliche Warn-Polygone (zusammengefasst) fuer das Karten-Overlay.
    dwd_warn_wfs: str = "https://maps.dwd.de/geoserver/dwd/ows"
    # Verzeichnis fuer den Offline-Kachel-Cache (themengetrennt je Anbieter). Dev: fest
    # im Backend-Ordner; Prod: Bind-Mount auf die externe SSD (/cache -> ${DATA_DIR}/kachelcache).
    kachel_cache_dir: str = str(_BACKEND / ".kachelcache")
    # Kontakt im VAPID-Anspruch (sub) für Web Push: mailto:name@host oder https://host ohne Pfad (so prüft es
    # py_vapid); die Push-Dienste verlangen eine Angabe, nutzen sie aber nur für Rückfragen.
    push_kontakt: str = "https://wetterwarte.local"
    # Sichere Adresse der App (HTTPS vor dem Frontend, docs/WARNUNGEN.md); die Oberfläche verweist dorthin, wenn
    # sie ohne HTTPS geöffnet wurde, denn nur dort gibt es Mitteilungen. Leer: keine bekannt.
    sichere_adresse: str = ""
    # Aktive Warnungen: der Melder prüft im Hintergrund in diesem Takt (Sekunden); 0 schaltet ihn ab.
    melder_takt_s: int = 300
    # Wolkenradar: so oft (Sekunden) nach neuen Satellitenbildern sehen; 0 schaltet es ab. Neu ist alle 10 Minuten eins.
    wolken_takt_s: int = 240


settings = Settings()
