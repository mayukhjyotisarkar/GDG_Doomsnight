"""
TERRAWATCH FastAPI Geospatial Intelligence Backend.
Serves planetary telemetry, monitored locations, live NASA EONET alerts,
historical time series, Before/After NASA GIBS comparison configs, and
AI environmental intelligence endpoints.
"""

from datetime import datetime, timezone
from pathlib import Path
import sys
from typing import Any, Dict, List, Optional

# Allow running uvicorn from either backend/ or repository root
_BACKEND_DIR = str(Path(__file__).resolve().parent)
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from data.earth_data import (
    COMPARISON_SCENARIOS,
    CURATED_ALERTS,
    GLOBAL_STATS,
    MONITORED_LOCATIONS,
    TIME_SERIES_DATA,
)
from services.ai_intelligence import analyze_query, generate_location_report
from services.nasa_eonet import fetch_live_nasa_eonet_alerts

app = FastAPI(
    title="TERRAWATCH Geospatial Intelligence API",
    description="Satellite-based environmental monitoring, NASA EONET integration, and AI analysis backend.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AIQueryRequest(BaseModel):
    query: str
    location_id: Optional[str] = None


@app.get("/api/health")
async def health_check() -> Dict[str, Any]:
    eonet = await fetch_live_nasa_eonet_alerts(limit=5)
    return {
        "status": "operational",
        "service": "terrawatch-api",
        "timestamp": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "nasa_eonet_live": eonet["live_connected"],
        "monitored_locations": len(MONITORED_LOCATIONS),
    }


@app.get("/api/overview")
async def get_overview() -> Dict[str, Any]:
    eonet = await fetch_live_nasa_eonet_alerts(limit=12)
    total_alerts = len(CURATED_ALERTS) + len(eonet["events"])
    stats = {
        **GLOBAL_STATS,
        "active_alerts": {
            **GLOBAL_STATS["active_alerts"],
            "value": str(total_alerts),
            "subvalue": "NASA EONET Live + Sentinel" if eonet["live_connected"] else "Sentinel + Cached Feed",
        },
    }
    return {
        "stats": stats,
        "nasa_eonet_live": eonet["live_connected"],
        "locations_count": len(MONITORED_LOCATIONS),
        "timestamp": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }


@app.get("/api/locations")
async def get_locations(
    continent: Optional[str] = Query(default=None),
) -> Dict[str, Any]:
    items = MONITORED_LOCATIONS
    if continent and continent.lower() != "all":
        items = [l for l in items if l["continent"].lower() == continent.lower()]
    return {"count": len(items), "locations": items}


@app.get("/api/locations/{location_id}")
async def get_location_detail(location_id: str) -> Dict[str, Any]:
    loc = next((l for l in MONITORED_LOCATIONS if l["id"] == location_id), None)
    if not loc:
        raise HTTPException(status_code=404, detail=f"Location '{location_id}' not found")
    return loc


@app.get("/api/alerts")
async def get_alerts(
    severity: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
) -> Dict[str, Any]:
    eonet = await fetch_live_nasa_eonet_alerts(limit=12)
    combined: List[Dict[str, Any]] = [*CURATED_ALERTS, *eonet["events"]]

    if severity and severity.upper() != "ALL":
        combined = [a for a in combined if a["severity"].upper() == severity.upper()]
    if category and category.lower() != "all":
        combined = [a for a in combined if category.lower() in a["category"].lower()]

    severity_rank = {"CRITICAL": 0, "HIGH": 1, "MODERATE": 2, "ELEVATED": 3}
    combined.sort(key=lambda a: (severity_rank.get(a["severity"], 9), a["detection_date"]), reverse=False)

    return {
        "count": len(combined),
        "nasa_eonet_live": eonet["live_connected"],
        "alerts": combined,
    }


@app.get("/api/timeseries")
async def get_timeseries(
    start_year: int = Query(default=2000, ge=2000, le=2026),
    end_year: int = Query(default=2026, ge=2000, le=2026),
) -> Dict[str, Any]:
    filtered = [pt for pt in TIME_SERIES_DATA if start_year <= pt["year"] <= end_year]
    return {
        "start_year": start_year,
        "end_year": end_year,
        "series": filtered,
        "provenance_legend": {
            "observed": "2000–2022: Observed satellite & agency records (FAO FRA, NASA MODIS, GISTEMP).",
            "processed_estimate": "2024–2025: Multi-sensor processed composite estimates (Sentinel-2/3, GHSL).",
            "simulated_demo": "2026: Near-term modeled projection for demonstration.",
        },
    }


@app.get("/api/comparisons")
async def get_comparisons() -> Dict[str, Any]:
    return {
        "count": len(COMPARISON_SCENARIOS),
        "scenarios": COMPARISON_SCENARIOS,
    }


@app.post("/api/ai/analyze")
async def ai_analyze(req: AIQueryRequest) -> Dict[str, Any]:
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query must not be empty.")
    eonet = await fetch_live_nasa_eonet_alerts(limit=12)
    total_alerts = len(CURATED_ALERTS) + len(eonet["events"])
    return analyze_query(
        query=req.query,
        focus_location_id=req.location_id,
        active_alerts_count=total_alerts,
    )


@app.get("/api/ai/report/{location_id}")
async def ai_location_report(location_id: str) -> Dict[str, Any]:
    report = generate_location_report(location_id)
    if not report:
        raise HTTPException(status_code=404, detail=f"Location '{location_id}' not found")
    return report
