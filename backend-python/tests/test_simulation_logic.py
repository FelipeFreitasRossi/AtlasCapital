import pytest

from app.models import SimulationRequest, StockIn
from app.simulation_logic import SimulationError, consolidate, simulate


def stock(ticker, qty, buy, current):
    return StockIn(ticker=ticker, name=ticker, quantity=qty, buyPrice=buy, currentPrice=current, purchaseDate="2026-01-02")


def test_consolidate_junta_lancamentos_do_mesmo_ticker():
    merged = consolidate([stock("PETR4", 10, 20, 30), stock("petr4", 30, 40, 30)])
    assert len(merged) == 1
    assert merged[0].quantity == 40
    assert merged[0].buyPrice == pytest.approx(35.0)


def test_compra_de_ativo_novo_aumenta_patrimonio():
    payload = SimulationRequest(stocks=[stock("PETR4", 10, 20, 30)], action="buy", ticker="vale3", quantity=5, price=60)
    result = simulate(payload)
    assert result.before.currentValue == 300
    assert result.after.currentValue == 600
    assert result.deltaCurrentValue == 300


def test_venda_considera_lancamentos_somados():
    # Antes da refatoração a venda olhava só o PRIMEIRO lançamento do ticker
    payload = SimulationRequest(
        stocks=[stock("PETR4", 10, 20, 30), stock("PETR4", 10, 25, 30)], action="sell", ticker="PETR4", quantity=15, price=30
    )
    result = simulate(payload)
    assert result.after.currentValue == 150


def test_venda_maior_que_posicao_gera_erro_claro():
    payload = SimulationRequest(stocks=[stock("PETR4", 10, 20, 30)], action="sell", ticker="PETR4", quantity=11, price=30)
    with pytest.raises(SimulationError, match="não é possível vender"):
        simulate(payload)


def test_venda_de_ativo_inexistente():
    payload = SimulationRequest(stocks=[], action="sell", ticker="ITUB4", quantity=1, price=30)
    with pytest.raises(SimulationError, match="não possui"):
        simulate(payload)
