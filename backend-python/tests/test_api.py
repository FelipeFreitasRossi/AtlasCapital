"""Testes de integração HTTP. Rodam quando FastAPI/httpx estão instalados
(pip install -r requirements-dev.txt); caso contrário são pulados."""

import time

import pytest

pytest.importorskip("fastapi")
pytest.importorskip("httpx")

import jwt  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.config import settings  # noqa: E402
from app.main import app  # noqa: E402
from app.routers.alerts import get_store  # noqa: E402
from app.alerts_store import AlertStore  # noqa: E402

USER = "65a1b2c3d4e5f6a7b8c9d0e1"


@pytest.fixture
def client(tmp_path):
    app.dependency_overrides[get_store] = lambda: AlertStore(tmp_path / "alerts.json")
    yield TestClient(app)
    app.dependency_overrides.clear()


def auth(user=USER):
    token = jwt.encode({"userId": user, "exp": int(time.time()) + 60}, settings.JWT_SECRET, algorithm="HS256")
    return {"Authorization": f"Bearer {token}"}


def test_health(client):
    assert client.get("/api/health").json()["status"] == "ok"


def test_alertas_exigem_autenticacao(client):
    assert client.get("/api/alerts").status_code == 401
    assert client.get("/api/alerts", headers={"Authorization": "Bearer lixo"}).status_code == 401


def test_fluxo_de_alertas(client):
    created = client.post("/api/alerts", json={"type": "price_target_above", "ticker": "PETR4", "thresholdPrice": 30}, headers=auth())
    assert created.status_code == 201
    assert client.get("/api/alerts", headers=auth("f" * 24)).json() == []
    check = client.post(
        "/api/alerts/check",
        json={"stocks": [{"ticker": "PETR4", "name": "Petrobras", "quantity": 1, "buyPrice": 20, "currentPrice": 31}], "totalPortfolioValue": 31},
        headers=auth(),
    ).json()
    assert len(check["newlyTriggered"]) == 1
    assert client.delete(f"/api/alerts/{created.json()['id']}", headers=auth()).status_code == 204


def test_previsao_exige_historico_suficiente(client):
    response = client.post("/api/forecast", json={"ticker": "PETR4", "horizonDays": 7, "history": [{"date": "2026-01-02", "price": 30}]})
    assert response.status_code == 422


def test_simulacao_com_erro_de_negocio(client):
    response = client.post("/api/simulate", json={"stocks": [], "action": "sell", "ticker": "PETR4", "quantity": 1, "price": 10})
    assert response.status_code == 400
