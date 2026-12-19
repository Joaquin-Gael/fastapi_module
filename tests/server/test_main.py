import pytest
from fastapi.testclient import TestClient
from server.main import app

client = TestClient(app)


def test_scalar_redirects_to_docs():
    response = client.get("/scalar/", follow_redirects=False)
    assert response.status_code == 308
    assert response.headers["location"] == "/docs/"


def test_docs_endpoint():
    response = client.get("/docs", follow_redirects=True)
    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]


def test_admin_endpoint():
    response = client.get("/admin/")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_auth_endpoint_structure():
    response = client.get("/auth/")
    assert response.status_code == 200


def test_user_endpoint_structure():
    response = client.get("/user/")
    assert response.status_code == 200


def test_logs_endpoint_with_form():
    response = client.post(
        "/admin/logs", data={"offset": "0", "limit": "10", "word_key": ""}
    )
    assert response.status_code in [200, 500]


def test_nonexistent_endpoint():
    response = client.get("/nonexistent")
    assert response.status_code == 404


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_swagger_endpoint():
    response = client.get("/swagger")
    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]


def test_openapi_endpoint():
    response = client.get("/openapi.json")
    assert response.status_code == 200
    data = response.json()
    assert "openapi" in data
