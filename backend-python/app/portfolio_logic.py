"""
Métricas da carteira e risco de concentração por setor.
"""

from typing import Literal

from app.models import PortfolioMetrics, SectorBreakdownItem, StockIn
from app.sectors import KNOWN_SECTORS, UNCLASSIFIED, classify_sector

Risk = Literal["baixo", "médio", "alto"]

HIGH_RISK_PERCENT = 45
MEDIUM_RISK_PERCENT = 28


def compute_sector_breakdown(stocks: list[StockIn]) -> list[SectorBreakdownItem]:
    totals_by_sector: dict[str, float] = {}
    total_value = 0.0

    for stock in stocks:
        value = stock.quantity * stock.currentPrice
        sector = classify_sector(stock.ticker)
        totals_by_sector[sector] = totals_by_sector.get(sector, 0.0) + value
        total_value += value

    if total_value <= 0:
        return []

    breakdown = [
        SectorBreakdownItem(sector=sector, value=round(value, 2), percent=round(value / total_value * 100, 2))
        for sector, value in totals_by_sector.items()
    ]
    # "Não classificado" vai sempre para o fim, mesmo sendo grande.
    breakdown.sort(key=lambda item: (item.sector == UNCLASSIFIED, -item.percent))
    return breakdown


def unclassified_percent(breakdown: list[SectorBreakdownItem]) -> float:
    return next((item.percent for item in breakdown if item.sector == UNCLASSIFIED), 0.0)


def classify_concentration_risk(breakdown: list[SectorBreakdownItem]) -> tuple[Risk, str | None]:
    """Risco medido apenas sobre setores conhecidos (não inventamos setor)."""
    classified = [item for item in breakdown if item.sector != UNCLASSIFIED]
    if not classified:
        return "baixo", None

    top = max(classified, key=lambda item: item.percent)
    if top.percent >= HIGH_RISK_PERCENT:
        return "alto", top.sector
    if top.percent >= MEDIUM_RISK_PERCENT:
        return "médio", top.sector
    return "baixo", top.sector


def build_diversification_suggestions(
    breakdown: list[SectorBreakdownItem], risk: str, top_sector: str | None
) -> list[str]:
    if not breakdown:
        return ["Cadastre ações na sua carteira para receber uma análise de diversificação."]

    suggestions: list[str] = []
    top_percent = next((item.percent for item in breakdown if item.sector == top_sector), 0.0)

    if risk == "alto" and top_sector:
        suggestions.append(
            f"Sua carteira está concentrada em {top_sector} ({top_percent:.1f}% do patrimônio). "
            "Reduzir essa exposição diminui o impacto de um evento específico do setor."
        )
    elif risk == "médio" and top_sector:
        suggestions.append(
            f"O setor de {top_sector} já representa {top_percent:.1f}% da carteira. "
            "Vale acompanhar para não aumentar ainda mais essa concentração."
        )
    elif top_sector:
        suggestions.append("Sua carteira está razoavelmente distribuída entre os setores identificados.")

    classified_sectors = {item.sector for item in breakdown if item.sector != UNCLASSIFIED}
    if len(classified_sectors) == 1:
        suggestions.append(
            "Todos os ativos identificados estão em um único setor — diversificar entre setores "
            "diferentes tende a reduzir o risco geral."
        )

    missing_sectors = sorted(set(KNOWN_SECTORS.values()) - classified_sectors - {"ETF de Índice"})
    if classified_sectors and missing_sectors and risk != "baixo":
        suggestions.append(
            "Setores ainda sem exposição na carteira: " + ", ".join(missing_sectors[:3]) + "."
        )

    unclassified = unclassified_percent(breakdown)
    if unclassified > 0:
        suggestions.append(
            f"{unclassified:.1f}% do patrimônio está em ativos sem setor identificado na nossa base; "
            "eles não entram no cálculo de concentração."
        )

    return suggestions


def compute_portfolio_metrics(stocks: list[StockIn]) -> PortfolioMetrics:
    invested_value = sum(stock.quantity * stock.buyPrice for stock in stocks)
    current_value = sum(stock.quantity * stock.currentPrice for stock in stocks)
    profit_loss = current_value - invested_value
    profit_loss_percent = (profit_loss / invested_value * 100) if invested_value > 0 else 0.0

    breakdown = compute_sector_breakdown(stocks)
    risk, top_sector = classify_concentration_risk(breakdown)

    return PortfolioMetrics(
        investedValue=round(invested_value, 2),
        currentValue=round(current_value, 2),
        profitLoss=round(profit_loss, 2),
        profitLossPercent=round(profit_loss_percent, 2),
        concentrationRisk=risk,
        topSector=top_sector,
        sectorBreakdown=breakdown,
    )
