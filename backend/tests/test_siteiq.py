"""SiteIQ Backend API Tests"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestHealth:
    def test_api_root(self):
        r = requests.get(f"{BASE_URL}/api/")
        assert r.status_code == 200
        assert "SiteIQ" in r.json().get("message", "")

class TestGeocode:
    def test_geocode_returns_results(self):
        r = requests.get(f"{BASE_URL}/api/geocode", params={"q": "London"})
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) > 0
        assert "lat" in data[0]
        assert "lng" in data[0]
        assert "display_name" in data[0]

    def test_geocode_short_query(self):
        r = requests.get(f"{BASE_URL}/api/geocode", params={"q": "L"})
        assert r.status_code == 422  # min_length=2

class TestAnalyze:
    """Test /api/analyze endpoint"""
    
    def test_analyze_urban_location(self):
        # London city center
        r = requests.post(f"{BASE_URL}/api/analyze", json={"lat": 51.5074, "lng": -0.1278, "radius": 1000})
        assert r.status_code == 200
        data = r.json()
        assert "overall_score" in data
        assert "grade" in data
        assert "factors" in data
        assert 0 <= data["overall_score"] <= 100
        assert data["grade"] in ["high", "moderate", "low"]
        assert len(data["factors"]) == 5
        assert "id" in data

    def test_analyze_rural_location(self):
        # Rural area
        r = requests.post(f"{BASE_URL}/api/analyze", json={"lat": 55.0, "lng": -3.0, "radius": 1000})
        assert r.status_code == 200
        data = r.json()
        assert 0 <= data["overall_score"] <= 100

    def test_analyze_response_structure(self):
        r = requests.post(f"{BASE_URL}/api/analyze", json={"lat": 40.7128, "lng": -74.0060})
        assert r.status_code == 200
        data = r.json()
        required_fields = ["id", "lat", "lng", "overall_score", "grade", "factors", 
                           "poi_count", "road_count", "transport_nodes"]
        for field in required_fields:
            assert field in data, f"Missing field: {field}"
        # Validate factors structure
        for factor in data["factors"]:
            assert "name" in factor
            assert "score" in factor
            assert "weight" in factor
            assert "impact" in factor

class TestSites:
    """Test /api/sites CRUD"""
    
    def test_list_sites(self):
        r = requests.get(f"{BASE_URL}/api/sites")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_analyze_and_list(self):
        r = requests.post(f"{BASE_URL}/api/analyze", json={"lat": 48.8566, "lng": 2.3522})
        assert r.status_code == 200
        site_id = r.json()["id"]
        
        # Verify it appears in list
        list_r = requests.get(f"{BASE_URL}/api/sites")
        assert list_r.status_code == 200
        ids = [s["id"] for s in list_r.json()]
        assert site_id in ids

    def test_delete_site(self):
        # Create a site first
        r = requests.post(f"{BASE_URL}/api/analyze", json={"lat": 35.6762, "lng": 139.6503})
        site_id = r.json()["id"]
        
        # Delete it
        del_r = requests.delete(f"{BASE_URL}/api/sites/{site_id}")
        assert del_r.status_code == 200
        
        # Verify deleted
        list_r = requests.get(f"{BASE_URL}/api/sites")
        ids = [s["id"] for s in list_r.json()]
        assert site_id not in ids

    def test_delete_nonexistent_site(self):
        r = requests.delete(f"{BASE_URL}/api/sites/nonexistent-id-12345")
        assert r.status_code == 404

class TestInsights:
    """Test /api/insights endpoint"""
    
    def test_get_ai_insights(self):
        # First analyze a site
        analyze_r = requests.post(f"{BASE_URL}/api/analyze", json={"lat": 51.5074, "lng": -0.1278})
        assert analyze_r.status_code == 200
        site_data = analyze_r.json()
        site_id = site_data["id"]
        
        # Get AI insights
        insights_r = requests.post(f"{BASE_URL}/api/insights", json={
            "site_id": site_id,
            "site_data": site_data
        }, timeout=40)
        assert insights_r.status_code == 200
        insights = insights_r.json()
        assert "summary" in insights
        assert "strengths" in insights
        assert "risks" in insights
        assert "recommendation" in insights
        assert isinstance(insights["strengths"], list)
        assert isinstance(insights["risks"], list)

    def test_get_cached_insights_not_found(self):
        r = requests.get(f"{BASE_URL}/api/insights/nonexistent-id-xyz")
        assert r.status_code == 404
