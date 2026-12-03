"""
Avaliação dos alertas contra um retrato da carteira (função pura).
"""

from app.models import AlertCheckRequest, AlertOut, StockIn


def _brl(value: float) -> str:
    """Formata em reais no padrão brasileiro: 1234.5 -> 'R$ 1.234,50'."""
    formatted = f"{value:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"R$ {formatted}"


def _positions(stocks: list[StockIn]) -> dict[str, tuple[float, float, float]]:
    """ticker -> (quantidade, preço médio de compra, preço atual)."""
    positions: dict[str, tuple[float, float, float]] = {}
    for stock in stocks:
        ticker = stock.ticker.upper()
        if ticker in positions:
            quantity, avg_price, _ = positions[ticker]
            total = quantity + stock.quantity
            positions[ticker] = (
                total,
                (quantity * avg_price + stock.quantity * stock.buyPrice) / total,
                stock.currentPrice,
            )
        else:
            positions[ticker] = (stock.quantity, stock.buyPrice, stock.currentPrice)
    return positions


def evaluate(alerts: list[AlertOut], snapshot: AlertCheckRequest) -> dict[str, str]:
    """Devolve `{id_do_alerta: mensagem}` dos alertas ativos que dispararam."""
    positions = _positions(snapshot.stocks)
    triggered: dict[str, str] = {}

    for alert in alerts:
        if alert.triggered:
            continue
        ticker = (alert.ticker or "").upper()
        position = positions.get(ticker)
        message: str | None = None

        if alert.type == "price_drop_percent" and position and alert.thresholdPercent:
            _, avg_price, current = position
            change = (current - avg_price) / avg_price * 100
            if change <= -alert.thresholdPercent:
                message = (
                    f"{ticker} caiu {abs(change):.1f}% em relação ao preço médio de compra "
                    f"(limite: {alert.thresholdPercent:g}%)."
                )

        elif alert.type == "price_target_above" and position and alert.thresholdPrice:
            current = position[2]
            if current >= alert.thresholdPrice:
                message = f"{ticker} atingiu {_brl(current)}, acima do alvo de {_brl(alert.thresholdPrice)}."

        elif alert.type == "price_target_below" and position and alert.thresholdPrice:
            current = position[2]
            if current <= alert.thresholdPrice:
                message = f"{ticker} está em {_brl(current)}, abaixo do limite de {_brl(alert.thresholdPrice)}."

        elif alert.type == "portfolio_value_above" and alert.thresholdValue:
            if snapshot.totalPortfolioValue >= alert.thresholdValue:
                message = (
                    f"Seu patrimônio atingiu {_brl(snapshot.totalPortfolioValue)} "
                    f"(meta: {_brl(alert.thresholdValue)})."
                )

        if message:
            triggered[alert.id] = message

    return triggered
