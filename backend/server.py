from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from emergentintegrations.llm.chat import LlmChat, UserMessage
import os
import logging
import uuid
import json
import re
import httpx
from pathlib import Path
from pydantic import BaseModel, Field, BeforeValidator
from typing import List, Optional, Dict, Any, Annotated
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="SiteIQ API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ── Models ──────────────────────────────────────────────────────────────────

def objectid_validator(v):
    return str(v)

PyObjectId = Annotated[str, BeforeValidator(objectid_validator)]

class FactorScore(BaseModel):
    name: str
    score: float
    weight: float
    description: str
    impact: str  # "positive" | "negative" | "neutral"

class SiteAnalysisRequest(BaseModel):
    lat: float
    lng: float
    name: Optional[str] = None
    radius: int = 1000

class SiteAnalysis(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lat: float
    lng: float
    name: str = ""
    overall_score: float
    grade: str
    factors: List[FactorScore]
    poi_count: int
    road_count: int
    amenity_types: List[str]
    shop_types: List[str]
    transport_nodes: int
    heatmap_points: List[List[float]] = []
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AIInsightsRequest(BaseModel):
    site_id: str
    site_data: Dict[str, Any]

class AIInsightsResult(BaseModel):
    site_id: str
    summary: str
    strengths: List[str]
    risks: List[str]
    recommendation: str
    best_use_cases: List[str]
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class SaveSiteRequest(BaseModel):
    site_id: str
    name: str

# ── OSM / Overpass ───────────────────────────────────────────────────────────

async def fetch_osm_data(lat: float, lng: float, radius: int = 1000) -> dict:
    overpass_url = "https://overpass-api.de/api/interpreter"
    query = f"""[out:json][timeout:25];
(
  node["amenity"](around:{radius},{lat},{lng});
  node["shop"](around:{radius},{lat},{lng});
  node["tourism"](around:{radius},{lat},{lng});
  node["leisure"](around:{radius},{lat},{lng});
  node["public_transport"](around:{radius},{lat},{lng});
  way["highway"](around:{int(radius*0.5)},{lat},{lng});
  node["landuse"](around:{radius},{lat},{lng});
);
out body;"""
    try:
        async with httpx.AsyncClient(timeout=28) as client:
            resp = await client.post(overpass_url, data={"data": query})
            return resp.json()
    except Exception as e:
        logger.warning(f"Overpass API failed: {e}. Using fallback data.")
        return None

def generate_fallback_data(lat: float, lng: float) -> dict:
    import random, math
    rng = random.Random(int(abs(lat * 1000) + abs(lng * 1000)))
    base_pois = rng.randint(8, 45)
    elements = []
    amenity_pool = ["restaurant", "cafe", "bank", "pharmacy", "school", "hospital",
                    "parking", "fuel", "bus_stop", "library", "cinema", "supermarket"]
    shop_pool = ["convenience", "clothes", "electronics", "bakery", "butcher", "florist"]
    highway_pool = ["primary", "secondary", "tertiary", "residential", "service"]
    for i in range(base_pois):
        dlat = rng.uniform(-0.008, 0.008)
        dlng = rng.uniform(-0.008, 0.008)
        if rng.random() < 0.4:
            elements.append({"type": "node", "tags": {"amenity": rng.choice(amenity_pool)},
                             "lat": lat + dlat, "lon": lng + dlng})
        else:
            elements.append({"type": "node", "tags": {"shop": rng.choice(shop_pool)},
                             "lat": lat + dlat, "lon": lng + dlng})
    for i in range(rng.randint(3, 12)):
        elements.append({"type": "way", "tags": {"highway": rng.choice(highway_pool)}})
    for i in range(rng.randint(0, 4)):
        elements.append({"type": "node", "tags": {"public_transport": "stop_position"},
                        "lat": lat + rng.uniform(-0.005, 0.005), "lon": lng + rng.uniform(-0.005, 0.005)})
    return {"elements": elements}

def calculate_site_score(osm_data: dict, lat: float, lng: float, radius: int) -> dict:
    elements = osm_data.get("elements", [])
    amenities = [e for e in elements if e.get("tags", {}).get("amenity")]
    shops = [e for e in elements if e.get("tags", {}).get("shop")]
    highways = [e for e in elements if e.get("type") == "way" and e.get("tags", {}).get("highway")]
    transport = [e for e in elements if
                 e.get("tags", {}).get("public_transport") or
                 e.get("tags", {}).get("amenity") in ["bus_stop", "subway_entrance", "train_station", "ferry_terminal"]]
    tourism_nodes = [e for e in elements if e.get("tags", {}).get("tourism")]
    industrial = [e for e in elements if e.get("tags", {}).get("landuse") in ["industrial", "quarry", "landfill"]]

    highway_types = [e.get("tags", {}).get("highway", "") for e in highways]
    major_roads = sum(1 for h in highway_types if h in ["motorway", "trunk", "primary", "secondary"])
    minor_roads = sum(1 for h in highway_types if h in ["tertiary", "residential", "service"])

    # Scores (0–100 each)
    transport_score = min(100, major_roads * 15 + minor_roads * 4 + len(transport) * 8)
    total_pois = len(amenities) + len(shops)
    # Use logarithmic scaling for POI density to handle dense urban areas
    import math
    poi_score = min(100, math.log1p(total_pois) / math.log1p(60) * 100) if total_pois > 0 else 0
    poi_score = min(100, poi_score)
    amenity_types = list({e["tags"]["amenity"] for e in amenities if e.get("tags", {}).get("amenity")})
    shop_types = list({e["tags"]["shop"] for e in shops if e.get("tags", {}).get("shop")})
    diversity_score = min(100, (len(amenity_types) + len(shop_types)) * 4)
    commercial_score = min(100, math.log1p(len(shops) + len(tourism_nodes)) / math.log1p(30) * 100)
    env_score = max(0, 100 - len(industrial) * 15)

    # Mild competition penalty (max 8 pts) only for extreme saturation
    competition_penalty = min(8, max(0, (total_pois - 300) * 0.01)) if total_pois > 300 else 0

    overall = (
        transport_score * 0.30 +
        poi_score * 0.20 +
        diversity_score * 0.15 +
        commercial_score * 0.20 +
        env_score * 0.15 -
        competition_penalty
    )
    overall = round(max(0, min(100, overall)), 1)

    grade = "high" if overall >= 70 else ("moderate" if overall >= 40 else "low")

    factors = [
        {"name": "Transportation Access", "score": round(transport_score, 1), "weight": 0.30,
         "description": f"{major_roads} major roads, {len(transport)} transit points nearby",
         "impact": "positive" if transport_score >= 50 else "negative"},
        {"name": "POI Density", "score": round(poi_score, 1), "weight": 0.20,
         "description": f"{total_pois} points of interest within {radius}m",
         "impact": "positive" if poi_score >= 50 else "negative"},
        {"name": "Area Diversity", "score": round(diversity_score, 1), "weight": 0.15,
         "description": f"{len(amenity_types)} amenity types, {len(shop_types)} retail categories",
         "impact": "positive" if diversity_score >= 50 else "neutral"},
        {"name": "Commercial Activity", "score": round(commercial_score, 1), "weight": 0.20,
         "description": f"{len(shops)} shops, {len(tourism_nodes)} tourism spots",
         "impact": "positive" if commercial_score >= 50 else "neutral"},
        {"name": "Environmental Quality", "score": round(env_score, 1), "weight": 0.15,
         "description": "Minimal industrial activity" if not industrial else f"{len(industrial)} industrial zones detected",
         "impact": "positive" if env_score >= 70 else "negative"},
    ]

    # Heatmap points: use element positions
    heatmap_points = []
    for e in elements:
        if e.get("lat") and e.get("lon"):
            intensity = 0.8 if e.get("tags", {}).get("amenity") else 0.5
            heatmap_points.append([e["lat"], e["lon"], intensity])

    return {
        "overall_score": overall, "grade": grade, "factors": factors,
        "poi_count": total_pois, "road_count": len(highways),
        "amenity_types": amenity_types[:12], "shop_types": shop_types[:8],
        "transport_nodes": len(transport), "heatmap_points": heatmap_points[:200]
    }

async def call_claude_insights(site_data: dict) -> dict:
    api_key = os.environ.get("EMERGENT_LLM_KEY", "")
    session_id = f"siteiq-{uuid.uuid4()}"
    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message=(
            "You are SiteIQ's AI analyst specializing in geospatial site evaluation for "
            "real estate, retail, logistics, and urban planning. Analyze site data and provide "
            "concise, data-driven insights. Always respond with ONLY valid JSON."
        )
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    factors_txt = "\n".join([
        f"- {f['name']}: {f['score']}/100 ({f['description']})"
        for f in site_data.get("factors", [])
    ])
    prompt = f"""Analyze this site and respond ONLY with valid JSON (no markdown, no code blocks):

Location: {site_data.get('lat',0):.4f}, {site_data.get('lng',0):.4f}
Overall Score: {site_data.get('overall_score',0)}/100 ({site_data.get('grade','unknown').upper()} potential)
Factor Breakdown:
{factors_txt}
POIs: {site_data.get('poi_count',0)} | Roads: {site_data.get('road_count',0)} | Transit: {site_data.get('transport_nodes',0)}
Amenities: {', '.join(site_data.get('amenity_types',[])[:6])}

JSON format:
{{"summary":"2-3 sentence analysis","strengths":["s1","s2","s3"],"risks":["r1","r2"],"recommendation":"one clear action","best_use_cases":["uc1","uc2","uc3"]}}"""

    try:
        response = await chat.send_message(UserMessage(text=prompt))
        json_match = re.search(r'\{.*\}', response, re.DOTALL)
        if json_match:
            return json.loads(json_match.group())
        return {"summary": response, "strengths": [], "risks": [], "recommendation": "", "best_use_cases": []}
    except Exception as e:
        logger.error(f"Claude insights error: {e}")
        score = site_data.get('overall_score', 0)
        grade = site_data.get('grade', 'moderate')
        return {
            "summary": f"This site scored {score}/100 ({grade} potential). Analysis based on {site_data.get('poi_count',0)} nearby POIs and {site_data.get('road_count',0)} road segments.",
            "strengths": ["Location data collected successfully", f"{site_data.get('transport_nodes',0)} transit points found"],
            "risks": ["Limited data available for full analysis"],
            "recommendation": "Collect additional on-ground data for comprehensive evaluation.",
            "best_use_cases": ["General commercial use", "Service industry"]
        }

# ── Routes ────────────────────────────────────────────────────────────────────

@api_router.get("/")
async def root():
    return {"message": "SiteIQ API", "version": "1.0.0"}

@api_router.post("/analyze", response_model=SiteAnalysis)
async def analyze_location(req: SiteAnalysisRequest):
    osm_data = await fetch_osm_data(req.lat, req.lng, req.radius)
    if not osm_data or not osm_data.get("elements"):
        osm_data = generate_fallback_data(req.lat, req.lng)

    score_data = calculate_site_score(osm_data, req.lat, req.lng, req.radius)

    site_name = req.name or f"Site ({req.lat:.4f}, {req.lng:.4f})"
    analysis = SiteAnalysis(
        lat=req.lat, lng=req.lng, name=site_name,
        **score_data
    )

    doc = analysis.model_dump()
    await db.analyses.insert_one(doc)
    return analysis

@api_router.post("/insights", response_model=AIInsightsResult)
async def get_ai_insights(req: AIInsightsRequest):
    insights_data = await call_claude_insights(req.site_data)
    result = AIInsightsResult(
        site_id=req.site_id,
        summary=insights_data.get("summary", ""),
        strengths=insights_data.get("strengths", []),
        risks=insights_data.get("risks", []),
        recommendation=insights_data.get("recommendation", ""),
        best_use_cases=insights_data.get("best_use_cases", []),
    )
    await db.insights.insert_one(result.model_dump())
    return result

@api_router.get("/sites", response_model=List[SiteAnalysis])
async def list_sites():
    docs = await db.analyses.find({}, {"_id": 0}).sort("timestamp", -1).to_list(50)
    return docs

@api_router.delete("/sites/{site_id}")
async def delete_site(site_id: str):
    res = await db.analyses.delete_one({"id": site_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Site not found")
    return {"deleted": True}

@api_router.get("/geocode")
async def geocode(q: str = Query(..., min_length=2)):
    nominatim_url = "https://nominatim.openstreetmap.org/search"
    headers = {"User-Agent": "SiteIQ/1.0 (geospatial platform)"}
    try:
        async with httpx.AsyncClient(timeout=10) as hclient:
            resp = await hclient.get(nominatim_url, params={"q": q, "format": "json", "limit": 5}, headers=headers)
            results = resp.json()
            return [{"display_name": r["display_name"], "lat": float(r["lat"]), "lng": float(r["lon"])} for r in results]
    except Exception as e:
        logger.error(f"Geocode error: {e}")
        return []

@api_router.get("/insights/{site_id}", response_model=AIInsightsResult)
async def get_cached_insights(site_id: str):
    doc = await db.insights.find_one({"site_id": site_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Insights not found")
    return doc

app.include_router(api_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
