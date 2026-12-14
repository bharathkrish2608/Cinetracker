from rest_framework.test import APIClient


def test_health_endpoint_returns_success_envelope():
    response = APIClient().get(
        "/api/v1/health/",
        HTTP_ORIGIN="http://localhost:5173",
    )

    assert response.status_code == 200
    assert response["Access-Control-Allow-Origin"] == "http://localhost:5173"
    assert response.json() == {
        "data": {"status": "ok", "service": "cinetrack-api"},
        "error": None,
    }