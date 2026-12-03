import json

import pytest
from pydantic import ValidationError

from app.alerts_logic import evaluate
from app.alerts_store import AlertStore, DuplicateAlertError
from app.models import AlertCheckRequest, AlertCreate, StockIn

USER_A = "a" * 24
USER_B = "b" * 24


def stock(ticker, qty, buy, current):
    return StockIn(ticker=ticker, name=ticker, quantity=qty, buyPrice=buy, currentPrice=current)


@pytest.fixture
def store(tmp_path):
    path = tmp_path / "alerts.json"
    # alerta legado sem dono deve ser preservado e invisível
    path.write_text(json.dumps([{"id": "legado", "type": "price_drop_percent", "ticker": "ITSA4",
                                 "thresholdPercent": 5.0, "createdAt": "2026-07-29T00:25:04", "triggered": False}]))
    return AlertStore(path)


def test_alertas_sao_isolados_por_usuario(store):
    created = store.create(USER_A, AlertCreate(type="price_target_above", ticker="petr4", thresholdPrice=40))
    assert created.ticker == "PETR4"
    assert [a.id for a in store.list_for_user(USER_A)] == [created.id]
    assert store.list_for_user(USER_B) == []
    assert store.delete(USER_B, created.id) is False
    assert store.delete(USER_A, created.id) is True
    raw = json.loads(store.path.read_text())
    assert [r["id"] for r in raw] == ["legado"]


def test_impede_alerta_ativo_duplicado(store):
    data = AlertCreate(type="price_drop_percent", ticker="VALE3", thresholdPercent=5)
    store.create(USER_A, data)
    with pytest.raises(DuplicateAlertError):
        store.create(USER_A, data)
    store.create(USER_B, data)  # outro usuário pode


def test_validacao_do_alerta():
    with pytest.raises(ValidationError):
        AlertCreate(type="price_drop_percent", ticker="VALE3")
    with pytest.raises(ValidationError):
        AlertCreate(type="price_target_below", thresholdPrice=10)
    with pytest.raises(ValidationError):
        AlertCreate(type="price_drop_percent", ticker="VALE3", thresholdPercent=150)
    alert = AlertCreate(type="portfolio_value_above", ticker="VALE3", thresholdValue=1000, thresholdPrice=3)
    assert alert.ticker is None and alert.thresholdPrice is None


def test_avaliacao_e_marcacao_dos_alertas(store):
    drop = store.create(USER_A, AlertCreate(type="price_drop_percent", ticker="PETR4", thresholdPercent=10))
    above = store.create(USER_A, AlertCreate(type="price_target_above", ticker="VALE3", thresholdPrice=70))
    total = store.create(USER_A, AlertCreate(type="portfolio_value_above", thresholdValue=1000))

    snapshot = AlertCheckRequest(
        stocks=[stock("PETR4", 10, 40, 35), stock("VALE3", 5, 60, 65)],
        totalPortfolioValue=675,
    )
    triggered = evaluate(store.list_for_user(USER_A), snapshot)
    assert set(triggered) == {drop.id}
    assert "12.5%" in triggered[drop.id]

    store.mark_triggered(USER_A, triggered)
    alerts = {a.id: a for a in store.list_for_user(USER_A)}
    assert alerts[drop.id].triggered is True
    assert alerts[drop.id].triggeredAt.endswith("+00:00")
    assert alerts[above.id].triggered is False

    # já disparado não dispara de novo; reset reativa
    assert evaluate(store.list_for_user(USER_A), snapshot) == {}
    store.reset(USER_A, drop.id)
    assert drop.id in evaluate(store.list_for_user(USER_A), snapshot)

    richer = AlertCheckRequest(stocks=snapshot.stocks, totalPortfolioValue=1500)
    result = evaluate(store.list_for_user(USER_A), richer)
    assert total.id in result and "R$ 1.500,00" in result[total.id]
