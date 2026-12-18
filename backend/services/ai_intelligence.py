"""
TERRAWATCH AI Environmental Intelligence Engine.
Performs quantitative geospatial reasoning over monitored locations, historical
satellite time-series, and live alert feeds. Produces concise environmental
briefings, ecological impact explanations, structured mini-charts, and
downloadable intelligence reports.
"""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from data.earth_data import GLOBAL_STATS, MONITORED_LOCATIONS, TIME_SERIES_DATA

GENERIC_GEO_WORDS = {
    "basin", "delta", "coast", "sheet", "central", "valley", "wetlands",
    "peatlands", "taiga", "reef", "greater", "north", "south", "east",
    "west", "united", "states", "lake", "river", "tropical", "boreal",
    "european", "permafrost", "mangrove", "megalopolis", "great", "barrier",
}


def _find_mentioned_locations(query_lower: str) -> List[Dict[str, Any]]:
    matches: List[Dict[str, Any]] = []
    seen_ids = set()

    for loc in MONITORED_LOCATIONS:
        short_hit = loc["short_name"].lower() in query_lower or loc["id"].replace("-", " ") in query_lower
        country_tokens = [c.strip().lower() for c in loc["country"].split("/") if len(c.strip()) >= 4]
        name_words = [
            w.strip("—,-/&()").lower()
            for w in loc["name"].split()
            if len(w.strip("—,-/&()")) >= 4 and w.strip("—,-/&()").lower() not in GENERIC_GEO_WORDS
        ]
        keyword_hit = any(c in query_lower for c in country_tokens) or any(w in query_lower for w in name_words)
        if (short_hit or keyword_hit) and loc["id"] not in seen_ids:
            matches.append(loc)
            seen_ids.add(loc["id"])
    return matches


def generate_location_report(location_id: str) -> Optional[Dict[str, Any]]:
    loc = next((item for item in MONITORED_LOCATIONS if item["id"] == location_id), None)
    if not loc:
        return None

    risk_drivers = []
    if loc["forest_change_5yr_pct"] <= -2.0:
        risk_drivers.append(f"accelerated canopy loss ({loc['forest_change_5yr_pct']}% over 5 years)")
    if loc["ndvi_change_yr"] <= -0.02:
        risk_drivers.append(f"declining vegetation vitality (NDVI {loc['ndvi']}, Δ {loc['ndvi_change_yr']:+.3f}/yr)")
    if loc["water_change_pct"] <= -5.0:
        risk_drivers.append(f"surface water contraction ({loc['water_change_pct']}% vs baseline)")
    if loc["urban_growth_pct"] >= 5.0:
        risk_drivers.append(f"rapid impervious urban expansion (+{loc['urban_growth_pct']}%)")
    if loc["temp_anomaly_c"] >= 1.8:
        risk_drivers.append(f"severe surface warming (+{loc['temp_anomaly_c']}°C anomaly)")

    if not risk_drivers:
        risk_drivers.append("moderate multi-factor environmental variability")

    now_utc = datetime.now(timezone.utc)
    return {
        "report_id": f"TW-RPT-{loc['id'].upper()}-{now_utc.strftime('%Y%m%d')}",
        "generated_at": now_utc.isoformat().replace("+00:00", "Z"),
        "location_name": loc["name"],
        "coordinates": f"{loc['lat']:.2f}°, {loc['lon']:.2f}°",
        "biome": loc["biome"],
        "status": loc["condition"],
        "data_source": loc["data_source"],
        "provenance": loc["provenance"],
        "executive_summary": (
            f"Multi-sensor orbital assessment classifies {loc['name']} as {loc['condition']}. "
            f"Primary change drivers include {', '.join(risk_drivers)}. "
            f"{loc['condition_summary']}"
        ),
        "key_metrics": {
            "forest_cover_pct": loc["forest_cover_pct"],
            "forest_change_5yr_pct": loc["forest_change_5yr_pct"],
            "ndvi": loc["ndvi"],
            "urban_growth_pct": loc["urban_growth_pct"],
            "water_change_pct": loc["water_change_pct"],
            "temp_anomaly_c": loc["temp_anomaly_c"],
        },
        "observed_changes": loc["recent_changes"],
        "ecological_consequences": [
            "Reduced regional carbon sequestration capacity and elevated local albedo/thermal feedback.",
            "Habitat corridor fragmentation threatening endemic biodiversity and watershed stability.",
            "Heightened sensitivity to extreme hydro-climatic events (drought, wildfire, or coastal surge).",
        ],
        "recommended_actions": [
            "Maintain high-cadence Sentinel-2 (10m) and Sentinel-1 SAR change detection alerts.",
            "Prioritize buffer-zone conservation, hydrological restoration, or green-corridor zoning.",
            "Integrate local ground-truth sensors with orbital NDVI & LST anomaly feeds.",
        ],
    }


def analyze_query(
    query: str,
    focus_location_id: Optional[str] = None,
    active_alerts_count: int = 12,
) -> Dict[str, Any]:
    q = query.strip()
    q_low = q.lower()

    mentioned = _find_mentioned_locations(q_low)
    if focus_location_id and not mentioned:
        focused = next((l for l in MONITORED_LOCATIONS if l["id"] == focus_location_id), None)
        if focused:
            mentioned = [focused]

    # 1. Compare two locations
    if ("compare" in q_low or " vs " in q_low or "versus" in q_low) and (
        len(mentioned) >= 2 or "urban" in q_low or "forest" in q_low
    ):
        if len(mentioned) >= 2:
            a, b = mentioned[0], mentioned[1]
        elif "urban" in q_low:
            # Default top 2 urbanizing regions
            by_urban = sorted(MONITORED_LOCATIONS, key=lambda x: x["urban_growth_pct"], reverse=True)
            a, b = by_urban[0], by_urban[1]
        else:
            by_loss = sorted(MONITORED_LOCATIONS, key=lambda x: x["forest_change_5yr_pct"])
            a, b = by_loss[0], by_loss[1]

        answer = (
            f"### Comparative Orbital Intelligence: {a['short_name']} vs. {b['short_name']}\n\n"
            f"- **Urban Expansion Rate:** **{a['short_name']}** expanded by **+{a['urban_growth_pct']}%** compared to **+{b['urban_growth_pct']}%** in **{b['short_name']}**.\n"
            f"- **Forest Cover & 5-Yr Trajectory:** {a['short_name']} holds **{a['forest_cover_pct']}%** canopy ({a['forest_change_5yr_pct']:+.1f}%), while {b['short_name']} holds **{b['forest_cover_pct']}%** ({b['forest_change_5yr_pct']:+.1f}%).\n"
            f"- **Vegetation Health (NDVI):** {a['short_name']} measures **{a['ndvi']:.2f}** ({a['ndvi_change_yr']:+.3f}/yr) vs. {b['short_name']} at **{b['ndvi']:.2f}** ({b['ndvi_change_yr']:+.3f}/yr).\n"
            f"- **Hydrological & Thermal Signal:** Surface water shifted **{a['water_change_pct']:+.1f}%** ({a['short_name']}) vs. **{b['water_change_pct']:+.1f}%** ({b['short_name']}); warming anomalies stand at **+{a['temp_anomaly_c']}°C** vs. **+{b['temp_anomaly_c']}°C**.\n\n"
            f"**Environmental Consequences:** Rapid impervious expansion amplifies urban heat island (UHI) intensity, lowers local evapotranspiration, and pressures adjacent agricultural or wetland watersheds."
        )

        return {
            "answer": answer,
            "highlights": [
                {"label": f"{a['short_name']} Urban", "value": f"+{a['urban_growth_pct']}%", "trend": "up"},
                {"label": f"{b['short_name']} Urban", "value": f"+{b['urban_growth_pct']}%", "trend": "up"},
                {"label": "Temp Differential", "value": f"{abs(a['temp_anomaly_c'] - b['temp_anomaly_c']):.2f}°C", "trend": "neutral"},
            ],
            "chart_data": {
                "type": "bar",
                "title": f"{a['short_name']} vs {b['short_name']} — Core Indicators",
                "unit": "% / scaled",
                "series": [
                    {"name": "Urban Growth %", "value": a["urban_growth_pct"], "secondary": b["urban_growth_pct"], "labelA": a["short_name"], "labelB": b["short_name"]},
                    {"name": "Forest Cover %", "value": a["forest_cover_pct"], "secondary": b["forest_cover_pct"], "labelA": a["short_name"], "labelB": b["short_name"]},
                    {"name": "NDVI (×100)", "value": round(a["ndvi"] * 100, 1), "secondary": round(b["ndvi"] * 100, 1), "labelA": a["short_name"], "labelB": b["short_name"]},
                    {"name": "Temp Anom (×10)", "value": round(a["temp_anomaly_c"] * 10, 1), "secondary": round(b["temp_anomaly_c"] * 10, 1), "labelA": a["short_name"], "labelB": b["short_name"]},
                ],
            },
            "referenced_locations": [a["id"], b["id"]],
            "report": generate_location_report(a["id"]),
            "provenance_note": "Derived from processed Sentinel-1/2, MODIS NDVI, and GHSL urban footprint composites.",
        }

    # 2. Specific single region inquiry
    if len(mentioned) == 1 and not any(kw in q_low for kw in ["which regions", "where has", "all regions", "global"]):
        loc = mentioned[0]
        report = generate_location_report(loc["id"])
        changes_bullets = "\n".join([f"- {item}" for item in loc["recent_changes"]])
        answer = (
            f"### Regional Satellite Assessment: {loc['name']}\n\n"
            f"**Status:** `{loc['condition']}` | **Biome:** {loc['biome']} | **Source:** {loc['data_source']}\n\n"
            f"{loc['condition_summary']}\n\n"
            f"**Key Detected Changes:**\n{changes_bullets}\n\n"
            f"**Projected Ecological Consequence:** Continued trajectory risks compounding carbon release, regional rainfall recycling disruption, and acute ecosystem stress under **+{loc['temp_anomaly_c']}°C** surface warming."
        )
        return {
            "answer": answer,
            "highlights": [
                {"label": "Forest Cover", "value": f"{loc['forest_cover_pct']}%", "trend": "down" if loc["forest_change_5yr_pct"] < 0 else "up"},
                {"label": "NDVI Health", "value": f"{loc['ndvi']:.2f}", "trend": "down" if loc["ndvi_change_yr"] < 0 else "up"},
                {"label": "Water Shift", "value": f"{loc['water_change_pct']:+.1f}%", "trend": "down" if loc["water_change_pct"] < 0 else "up"},
                {"label": "Temp Anomaly", "value": f"+{loc['temp_anomaly_c']}°C", "trend": "alert"},
            ],
            "chart_data": {
                "type": "line",
                "title": f"{loc['short_name']} — 2018–2026 Forest & Water Trajectory",
                "unit": "%",
                "series": [
                    {"name": str(pt["year"]), "value": pt["forest"], "secondary": pt["water"], "labelA": "Forest %", "labelB": "Water Index"}
                    for pt in loc["historical"]
                ],
            },
            "referenced_locations": [loc["id"]],
            "report": report,
            "provenance_note": f"Primary provenance: {loc['provenance'].replace('_', ' ').title()} ({loc['data_source']}).",
        }

    # 3. Declining vegetation health / NDVI
    if "vegetation" in q_low or "ndvi" in q_low or "greenness" in q_low or "drought" in q_low:
        declining = sorted(MONITORED_LOCATIONS, key=lambda x: x["ndvi_change_yr"])[:5]
        lines = "\n".join(
            [
                f"- **{l['short_name']} ({l['country']}):** NDVI **{l['ndvi']:.2f}** (`{l['ndvi_change_yr']:+.3f}/yr`) — {l['condition_summary']}"
                for l in declining
            ]
        )
        answer = (
            f"### Regions Exhibiting Sharpest Vegetation Health (NDVI) Decline\n\n"
            f"Across TerraWatch's global orbital composites (MODIS Terra & Sentinel-3), global mean land NDVI sits at **{GLOBAL_STATS['vegetation_health']['value']}** (`{GLOBAL_STATS['vegetation_health']['delta']}`). "
            f"The five most stressed monitored regions are:\n\n{lines}\n\n"
            f"**Ecological Impact:** Declining photosynthetic capacity weakens terrestrial carbon sinks, accelerates topsoil desiccation, and raises dry-season wildfire ignition risk across tropical and boreal margins."
        )
        return {
            "answer": answer,
            "highlights": [
                {"label": "Steepest Drop", "value": f"{declining[0]['short_name']} ({declining[0]['ndvi_change_yr']:+.3f})", "trend": "down"},
                {"label": "Global Mean NDVI", "value": GLOBAL_STATS["vegetation_health"]["value"], "trend": "down"},
                {"label": "Stressed Hotspots", "value": f"{len([l for l in MONITORED_LOCATIONS if l['ndvi_change_yr'] < -0.02])} Regions", "trend": "alert"},
            ],
            "chart_data": {
                "type": "bar",
                "title": "Annual NDVI Change by Most Affected Regions (×1000)",
                "unit": "NDVI ×1000",
                "series": [
                    {"name": l["short_name"], "value": round(l["ndvi_change_yr"] * 1000, 1)}
                    for l in declining
                ],
            },
            "referenced_locations": [l["id"] for l in declining[:4]],
            "report": generate_location_report(declining[0]["id"]),
            "provenance_note": "Processed estimate derived from NASA MODIS MOD13C2 & Copernicus Sentinel-3 vegetation composites.",
        }

    # 4. Deforestation / forest cover decrease
    if "forest" in q_low or "deforest" in q_low or "canopy" in q_low or "tree" in q_low:
        worst = sorted(MONITORED_LOCATIONS, key=lambda x: x["forest_change_5yr_pct"])[:5]
        lines = "\n".join(
            [
                f"- **{l['short_name']} ({l['country']}):** **{l['forest_change_5yr_pct']:+.1f}%** 5-yr canopy change (Current cover: **{l['forest_cover_pct']}%**) — *{l['data_source']}*"
                for l in worst
            ]
        )
        answer = (
            f"### Global Deforestation & Canopy Loss Hotspots (2021–2026)\n\n"
            f"Global forest cover stands at **{GLOBAL_STATS['forest_coverage']['value']}** (**{GLOBAL_STATS['forest_coverage']['subvalue']}**), losing approximately **{GLOBAL_STATS['forest_coverage']['delta']}**.\n\n"
            f"{lines}\n\n"
            f"**Environmental Consequences:** Tropical and boreal canopy loss accounts for ~10–12% of anthropogenic CO₂ emissions, degrades regional rainfall recycling (notably Amazonian atmospheric rivers), and accelerates peatland carbon oxidation in Borneo and the Congo Basin."
        )
        return {
            "answer": answer,
            "highlights": [
                {"label": "Highest 5-Yr Loss", "value": f"{worst[0]['short_name']} ({worst[0]['forest_change_5yr_pct']}%)", "trend": "down"},
                {"label": "Global Forest Cover", "value": GLOBAL_STATS["forest_coverage"]["value"], "trend": "down"},
                {"label": "Annual Net Change", "value": GLOBAL_STATS["forest_coverage"]["delta"], "trend": "alert"},
            ],
            "chart_data": {
                "type": "bar",
                "title": "5-Year Forest Canopy Change (%)",
                "unit": "%",
                "series": [{"name": l["short_name"], "value": l["forest_change_5yr_pct"]} for l in worst],
            },
            "referenced_locations": [l["id"] for l in worst[:4]],
            "report": generate_location_report(worst[0]["id"]),
            "provenance_note": "Combines FAO FRA / Global Forest Watch observed baselines with Sentinel-2 MSI processed estimates.",
        }

    # 5. Water loss / rivers / lakes / glaciers
    if "water" in q_low or "lake" in q_low or "river" in q_low or "aral" in q_low or "glacier" in q_low or "ice" in q_low:
        water_loss = sorted(MONITORED_LOCATIONS, key=lambda x: x["water_change_pct"])[:5]
        lines = "\n".join(
            [
                f"- **{l['short_name']} ({l['country']}):** **{l['water_change_pct']:+.1f}%** surface water shift — {l['condition_summary']}"
                for l in water_loss
            ]
        )
        answer = (
            f"### Global Surface Water & Hydrological Stress Analysis\n\n"
            f"Satellite altimetry and optical water masks (Landsat-9, NASA SWOT, GRACE-FO) reveal acute hydrological contraction across endorheic basins and major wetlands:\n\n"
            f"{lines}\n\n"
            f"**Cryosphere Counter-Signal:** Meanwhile, **Greenland (+14.8%)** and **Siberian Permafrost (+6.4%)** show expanding meltwater pond area driven by >2.6°C Arctic warming.\n\n"
            f"**Consequences:** Shrinking basins trigger saline dust emissions, collapse freshwater fisheries, and intensify transboundary agricultural water stress."
        )
        return {
            "answer": answer,
            "highlights": [
                {"label": "Most Severe Contraction", "value": f"{water_loss[0]['short_name']} ({water_loss[0]['water_change_pct']}%)", "trend": "down"},
                {"label": "Global Water Index", "value": f"{TIME_SERIES_DATA[-1]['water_index']} / 100", "trend": "down"},
                {"label": "Arctic Melt Signal", "value": "Greenland +14.8%", "trend": "alert"},
            ],
            "chart_data": {
                "type": "bar",
                "title": "5-Year Surface Water Area Change (%)",
                "unit": "%",
                "series": [{"name": l["short_name"], "value": l["water_change_pct"]} for l in water_loss],
            },
            "referenced_locations": [l["id"] for l in water_loss[:4]],
            "report": generate_location_report(water_loss[0]["id"]),
            "provenance_note": "Observed via NASA Landsat-8/9, ICESat-2, SWOT, and MapBiomas Water datasets.",
        }

    # 6. Urbanization / cities
    if "urban" in q_low or "city" in q_low or "cities" in q_low or "sprawl" in q_low:
        top_urban = sorted(MONITORED_LOCATIONS, key=lambda x: x["urban_growth_pct"], reverse=True)[:5]
        lines = "\n".join(
            [
                f"- **{l['short_name']} ({l['country']}):** **+{l['urban_growth_pct']}%** built-up growth | Temp anomaly **+{l['temp_anomaly_c']}°C**"
                for l in top_urban
            ]
        )
        answer = (
            f"### Rapid Urbanization & Impervious Surface Expansion\n\n"
            f"Global built-up land expanded **{GLOBAL_STATS['urban_expansion']['value']}** (**{GLOBAL_STATS['urban_expansion']['delta']}**). Top expansion corridors tracked by Sentinel-1 SAR & VIIRS Nighttime Lights:\n\n"
            f"{lines}\n\n"
            f"**Environmental Impact:** Unbuffered urban sprawl converts fertile delta cropland and coastal wetlands into heat-retaining concrete, elevating flood runoff and urban heat island temperatures by 2–4°C."
        )
        return {
            "answer": answer,
            "highlights": [
                {"label": "Fastest Expansion", "value": f"{top_urban[0]['short_name']} (+{top_urban[0]['urban_growth_pct']}%)", "trend": "up"},
                {"label": "Global Urban Growth", "value": GLOBAL_STATS["urban_expansion"]["value"], "trend": "up"},
                {"label": "Annual Built-Up Gain", "value": GLOBAL_STATS["urban_expansion"]["delta"], "trend": "up"},
            ],
            "chart_data": {
                "type": "bar",
                "title": "5-Year Urban Footprint Expansion (%)",
                "unit": "%",
                "series": [{"name": l["short_name"], "value": l["urban_growth_pct"]} for l in top_urban],
            },
            "referenced_locations": [l["id"] for l in top_urban[:4]],
            "report": generate_location_report(top_urban[0]["id"]),
            "provenance_note": "Processed estimate from Copernicus Global Human Settlement Layer (GHSL) & NASA VIIRS Black Marble.",
        }

    # 7. Climate / warming / general planetary status summary
    hottest = sorted(MONITORED_LOCATIONS, key=lambda x: x["temp_anomaly_c"], reverse=True)[:5]
    lines = "\n".join(
        [
            f"- **{l['short_name']}:** **+{l['temp_anomaly_c']}°C** surface anomaly | Condition: `{l['condition']}`"
            for l in hottest
        ]
    )
    answer = (
        f"### Planetary Environmental Intelligence Briefing\n\n"
        f"TerraWatch is currently monitoring **{len(MONITORED_LOCATIONS)} priority global biomes** and **{active_alerts_count} active satellite alerts**.\n\n"
        f"**Top Thermal & Climate Stress Zones:**\n{lines}\n\n"
        f"**Integrated Synthesis:** Global forest cover sits at **{GLOBAL_STATS['forest_coverage']['value']}**, mean land NDVI is **{GLOBAL_STATS['vegetation_health']['value']}**, and urban footprint is expanding at **{GLOBAL_STATS['urban_expansion']['value']}**. "
        f"Ask me to drill into a specific biome (e.g., *Amazon Basin*, *Aral Sea*, *Borneo*, *Cairo*), rank vegetation decline, or compare two regions."
    )
    return {
        "answer": answer,
        "highlights": [
            {"label": "Peak Warming Zone", "value": f"{hottest[0]['short_name']} (+{hottest[0]['temp_anomaly_c']}°C)", "trend": "alert"},
            {"label": "Active Alerts", "value": str(active_alerts_count), "trend": "alert"},
            {"label": "Critical Biomes", "value": str(len([l for l in MONITORED_LOCATIONS if l["condition"] == "CRITICAL"])), "trend": "down"},
        ],
        "chart_data": {
            "type": "bar",
            "title": "Top Regional Temperature Anomalies (°C vs Pre-Industrial)",
            "unit": "°C",
            "series": [{"name": l["short_name"], "value": l["temp_anomaly_c"]} for l in hottest],
        },
        "referenced_locations": [l["id"] for l in hottest[:4]],
        "report": generate_location_report(hottest[0]["id"]),
        "provenance_note": "Synthesized from NASA MODIS/GISTEMP/EONET observed feeds and Copernicus Sentinel processed estimates.",
    }
