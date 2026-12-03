from app.models import StockIn
from app.portfolio_logic import (
    classify_concentration_risk,
    compute_portfolio_metrics,
    compute_sector_breakdown,
    unclassified_percent,
)
from app.sectors import UNCLASSIFIED, classify_sector


def stock(ticker, qty, buy, current):
    return StockIn(ticker=ticker, name=ticker, quantity=qty, buyPrice=buy, currentPrice=current, purchaseDate="2026-01-02")


def test_ticker_desconhecido_nao_recebe_setor_inventado():
    assert classify_sector("XPTO3") == UNCLASSIFIED
    assert classify_sector("petr4") == "Petróleo e Gás"
    assert classify_sector("VALE3.SA") == "Mineração"


def test_breakdown_soma_100_e_nao_classificado_fica_por_ultimo():
    breakdown = compute_sector_breakdown([stock("XPTO3", 100, 10, 10), stock("PETR4", 10, 30, 30), stock("ITUB4", 10, 30, 30)])
    assert round(sum(item.percent for item in breakdown), 1) == 100.0
    assert breakdown[-1].sector == UNCLASSIFIED
    assert unclassified_percent(breakdown) == 62.5


def test_risco_ignora_parcela_nao_classificada():
    breakdown = compute_sector_breakdown([stock("XPTO3", 1000, 10, 10), stock("PETR4", 1, 30, 30), stock("ITUB4", 1, 30, 30)])
    risk, top = classify_concentration_risk(breakdown)
    assert risk == "baixo"
    assert top in ("Petróleo e Gás", "Bancos")


def test_risco_alto_quando_setor_passa_de_45_por_cento():
    breakdown = compute_sector_breakdown([stock("PETR4", 10, 30, 30), stock("PRIO3", 10, 30, 30), stock("ITUB4", 2, 30, 30)])
    assert classify_concentration_risk(breakdown) == ("alto", "Petróleo e Gás")


def test_metricas_da_carteira():
    metrics = compute_portfolio_metrics([stock("PETR4", 10, 20, 25), stock("VALE3", 5, 60, 54)])
    assert metrics.investedValue == 500
    assert metrics.currentValue == 520
    assert metrics.profitLoss == 20
    assert metrics.profitLossPercent == 4.0


def test_carteira_vazia():
    metrics = compute_portfolio_metrics([])
    assert metrics.currentValue == 0
    assert metrics.concentrationRisk == "baixo"
    assert metrics.sectorBreakdown == []
