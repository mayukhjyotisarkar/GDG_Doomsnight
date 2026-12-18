"""
Live NASA EONET (Earth Observatory Natural Event Tracker) v3 API client.
Fetches genuine active satellite-observed natural events worldwide with
in-memory caching and graceful offline fallback.
"""

import time
from typing import Any, Dict, List, Optional
import httpx

EONET_URL = "https://eonet.gsfc.nasa.gov/api/v3/events"
CACHE_TTL_SECONDS = 600

_cache_events: List[Dict[str, Any]] = []
_cache_timestamp: float = 0.0
_last_live_success: bool = False


CATEGORY_MAP = {
    "wildfires": ("Wildfire", "HIGH", "Inspect active thermal perimeter via NASA FIRMS VIIRS 375m and assess downwind smoke aerosol plume trajectory."),
    "severeStorms": ("Severe Storm", "HIGH", "Track storm eye pressure, coastal surge inundation via Sentinel-1 SAR, and post-landfall flood extent."),
    "volcanoes": ("Volcanic Activity", "MODERATE", "Monitor SO2 emissions via Sentinel-5P TROPOMI and ash cloud dispersion across regional aviation corridors."),
    "seaLakeIce": ("Cryosphere / Sea Ice", "MODERATE", "Track iceberg drift trajectory and polar albedo shift via Sentinel-1 SAR and CryoSat-2 altimetry."),
    "floods": ("Flooding", "CRITICAL", "Map inundated settlements and cropland extent using cloud-penetrating Sentinel-1 radar change detection."),
    "drought": ("Drought", "HIGH", "Analyze MODIS NDVI anomalies and GRACE-FO terrestrial water storage deficits across affected basins."),
    "landslides": ("Landslide", "HIGH", "Run interferometric SAR (InSAR) slope stability check and verify road/watershed blockages."),
}


async def fetch_live_nasa_eonet_alerts(limit: int = 12) -> Dict[str, Any]:
    """Fetch open events from NASA EONET v3 API with caching."""
    global _cache_events, _cache_timestamp, _last_live_success

    now = time.time()
    if _cache_events and (now - _cache_timestamp) < CACHE_TTL_SECONDS:
        return {
            "live_connected": _last_live_success,
            "events": _cache_events[:limit],
        }

    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(EONET_URL, params={"status": "open", "limit": limit})
            resp.raise_for_status()
            payload = resp.json()

        parsed: List[Dict[str, Any]] = []
        for idx, ev in enumerate(payload.get("events", [])):
            geometries = ev.get("geometry") or []
            if not geometries:
                continue
            latest_geo = geometries[-1]
            coords = latest_geo.get("coordinates")
            if not coords or not isinstance(coords, list):
                continue

            # Handle Point [lon, lat] or Polygon [[[lon, lat], ...]]
            if isinstance(coords[0], (int, float)) and len(coords) >= 2:
                lon, lat = float(coords[0]), float(coords[1])
            elif isinstance(coords[0], list) and coords[0] and isinstance(coords[0][0], list):
                lon, lat = float(coords[0][0][0]), float(coords[0][0][1])
            else:
                continue

            cats = ev.get("categories") or []
            cat_id = cats[0].get("id", "wildfires") if cats else "wildfires"
            cat_title, severity, investigation = CATEGORY_MAP.get(
                cat_id,
                (
                    cats[0].get("title", "Environmental Event") if cats else "Environmental Event",
                    "MODERATE",
                    "Verify optical and radar satellite imagery via NASA Worldview and Copernicus Browser.",
                ),
            )

            raw_date = str(latest_geo.get("date", ""))[:10] or "2026-12-18"
            sources = ev.get("sources") or []
            src_id = sources[0].get("id", "NASA EONET") if sources else "NASA EONET"

            parsed.append(
                {
                    "id": f"eonet-{ev.get('id', idx)}",
                    "event": ev.get("title", "Active Earth Observation Event"),
                    "category": cat_title,
                    "location": f"{abs(lat):.2f}°{'N' if lat >= 0 else 'S'}, {abs(lon):.2f}°{'E' if lon >= 0 else 'W'}",
                    "location_id": None,
                    "lat": round(lat, 3),
                    "lon": round(lon, 3),
                    "severity": severity,
                    "detection_date": raw_date,
                    "source": f"NASA EONET v3 ({src_id})",
                    "provenance": "observed",
                    "suggested_investigation": investigation,
                    "metric_badge": "LIVE SATELLITE FEED",
                    "external_url": ev.get("link"),
                }
            )

        _cache_events = parsed
        _cache_timestamp = now
        _last_live_success = True
        return {"live_connected": True, "events": parsed[:limit]}

    except Exception:
        _last_live_success = False
        return {"live_connected": False, "events": _cache_events[:limit]}
