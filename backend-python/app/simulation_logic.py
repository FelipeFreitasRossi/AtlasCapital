"""
Lógica da simulação "E se": aplica uma compra ou venda hipotética sobre a
carteira recebida (sem gravar nada) e devolve o retrato antes/depois.
"""

from app.models import SimulationRequest, SimulationResponse, StockIn
from app.portfolio_logic import compute_portfolio_metrics

EPSILON = 1e-9


class SimulationError(ValueError):
    pass


def consolidate(stocks: list[StockIn]) -> list[StockIn]:
    """Junta lançamentos do mesmo ticker em uma posição (preço médio ponderado)."""
    positions: dict[str, StockIn] = {}
    for stock in stocks:
        ticker = stock.ticker.upper()
        if ticker not in positions:
            positions[ticker] = stock.model_copy()
            continue
        current = positions[ticker]
        quantity = current.quantity + stock.quantity
        current.buyPrice = (current.quantity * current.buyPrice + stock.quantity * stock.buyPrice) / quantity
        current.quantity = quantity
        current.currentPrice = stock.currentPrice
    return list(positions.values())


def apply_operation(stocks: list[StockIn], payload: SimulationRequest) -> list[StockIn]:
    ticker = payload.ticker.strip().upper()
    market_price = payload.currentPrice if payload.currentPrice is not None else payload.price

    updated = consolidate(stocks)
    existing = next((stock for stock in updated if stock.ticker.upper() == ticker), None)

    if payload.action == "buy":
        if existing:
            total_quantity = existing.quantity + payload.quantity
            existing.buyPrice = round(
                (existing.quantity * existing.buyPrice + payload.quantity * payload.price) / total_quantity, 4
            )
            existing.quantity = total_quantity
            existing.currentPrice = market_price
        else:
            updated.append(
                StockIn(
                    ticker=ticker,
                    name=payload.name or ticker,
                    quantity=payload.quantity,
                    buyPrice=payload.price,
                    currentPrice=market_price,
                    purchaseDate="",
                )
            )
        return updated

    # Venda
    if not existing:
        raise SimulationError(f"Você não possui {ticker} na carteira para vender.")
    if payload.quantity > existing.quantity + EPSILON:
        raise SimulationError(
            f"Você possui {existing.quantity:g} ações de {ticker} — não é possível vender {payload.quantity:g}."
        )
    # Na venda, o "preço da operação" é o valor recebido: o que sai da carteira
    # é o valor de mercado das ações vendidas (o caixa não é modelado).
    existing.quantity -= payload.quantity
    existing.currentPrice = market_price
    if existing.quantity <= EPSILON:
        updated = [stock for stock in updated if stock.ticker.upper() != ticker]
    return updated


def simulate(payload: SimulationRequest) -> SimulationResponse:
    before = compute_portfolio_metrics(consolidate(payload.stocks))
    after = compute_portfolio_metrics(apply_operation(payload.stocks, payload))

    warning = None
    if after.concentrationRisk == "alto" and before.concentrationRisk != "alto":
        warning = f"Essa operação deixaria sua carteira concentrada em {after.topSector}."

    return SimulationResponse(
        before=before,
        after=after,
        deltaCurrentValue=round(after.currentValue - before.currentValue, 2),
        deltaProfitLoss=round(after.profitLoss - before.profitLoss, 2),
        warning=warning,
    )
