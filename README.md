# TERRAWATCH — Explore Earth. Detect Change. Protect Tomorrow.

A futuristic 3D satellite-based environmental intelligence platform built with React, TypeScript, Tailwind CSS, Three.js / React Three Fiber, Framer Motion, Recharts, Leaflet, and Python FastAPI.

## Architecture

- **Frontend (`frontend/`)**: React + TypeScript + Vite + React Three Fiber + Drei + Custom GLSL Earth/Atmosphere Shaders + Leaflet (NASA GIBS & ESRI satellite tiles) + Recharts + Framer Motion.
- **Backend (`backend/`)**: Python FastAPI serving global telemetry, 14 monitored priority biomes, live NASA EONET v3 natural event feeds, historical satellite time-series, NASA GIBS Before/After comparison configs, and the TERRA-AI environmental intelligence engine.

## Quick Start

### 1. Start the Python FastAPI Backend
```powershell
cd e:\doomsnight\backend
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Start the Frontend Dev Server
```powershell
cd e:\doomsnight\frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

## Data Provenance

TERRAWATCH explicitly labels all indicators across three transparency tiers:
- **Observed Satellite Data**: Live NASA EONET v3 events, NASA GIBS Worldview MODIS Terra WMS/WMTS imagery, NASA Blue/Black Marble textures, FAO FRA & ICESat-2 records.
- **Processed Satellite Estimate**: Multi-sensor composites grounded in Copernicus Sentinel-1/2/3, Hansen Global Forest Change, GHSL, and MODIS NDVI.
- **Simulated / Projected Demo**: Near-term 2026 forecast points, interactive 3D shader heatmaps, and synthetic offline comparison fallbacks.
