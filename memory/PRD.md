# SiteIQ - PRD

## Overview
SiteIQ is a web-based intelligent mapping platform that evaluates any location using multiple geospatial factors and produces a Site Readiness Score (0–100) with clear, explainable insights.

## Architecture
- **Frontend**: React 19, Leaflet (react-leaflet v5), Tailwind CSS, shadcn/ui components
- **Backend**: FastAPI, MongoDB (Motor), emergentintegrations (Claude Sonnet 4.5)
- **Data**: OpenStreetMap via Overpass API, Nominatim geocoding, CartoDB map tiles
- **AI**: Claude Sonnet 4.5 via EMERGENT_LLM_KEY

## App Name
SiteIQ

## User Choices
- AI: Claude Sonnet 4.5
- Map: Leaflet (react-leaflet)
- Data: OpenStreetMap/Overpass API (real data)
- Export: PDF via jsPDF
- Theme: Dark + Light mode

## What's Been Implemented (Feb 2026)

### Backend (/app/backend/server.py)
- `POST /api/analyze` - Fetches OSM Overpass data, calculates 5-factor site score
- `POST /api/insights` - Claude Sonnet 4.5 AI insights (summary, strengths, risks, recommendation)
- `GET /api/sites` - List all analyzed sites from MongoDB
- `DELETE /api/sites/{site_id}` - Remove saved site
- `GET /api/geocode?q=query` - Nominatim location search proxy
- Scoring algorithm: logarithmic POI scaling, 5 weighted factors (transport 30%, POI density 20%, diversity 15%, commercial 20%, environmental 15%)
- Fallback synthetic data when Overpass API fails/times out

### Frontend Components
- **MapDashboard.jsx**: Full-screen Leaflet map, click-to-analyze, CartoDB light/dark tiles
- **TopNavbar.jsx**: Search with debounced Nominatim results, dark/light toggle
- **ScorePanel.jsx**: Collapsible right panel with score gauge + 3 tabs (Breakdown, AI Insights, Data)
- **LayerControl.jsx**: Left panel with Heatmap, Drive Zones, Saved Sites toggles
- **ScoreGauge.jsx**: Animated SVG circular gauge with signal colors
- **HeatmapLayer.jsx**: leaflet.heat integration for POI intensity heatmap
- **ComparisonModal.jsx**: Multi-site side-by-side comparison (up to 3 sites)
- **ReportExport.jsx**: PDF generation with jsPDF (score, factors, AI insights)
- **HeatmapLayer.jsx**: Dynamic leaflet.heat import

## Core Requirements (Static)
- [x] Multi-layer geospatial analysis
- [x] AI-based site scoring engine (Claude)
- [x] Hotspot/heatmap detection
- [x] Interactive map interface (click-to-analyze)
- [x] Accessibility/catchment analysis (10/20/30 min drive zones)
- [x] Explainable AI insights
- [x] PDF export
- [x] Dark/light mode
- [x] Location search

## P1 Features (Backlog)
- Isochrone polygons (true drive-time zones, needs routing engine like OSRM)
- User authentication (save sites to account)
- Historical analysis comparison
- Batch location upload (CSV)

## P2 Features
- Competitor density heatmap (query specific business types)
- Population data integration (census API)
- Custom scoring weight sliders
- Team collaboration / shared reports
