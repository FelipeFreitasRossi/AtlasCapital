"""
Projeção estatística de preço a partir de fechamentos REAIS.

Antes desta refatoração a "previsão" partia de uma série histórica
SINTÉTICA (passeio aleatório gerado com uma semente baseada no ticker) —
ou seja, o gráfico mostrava preços passados inventados. Agora o histórico
vem do Yahoo Finance (buscado pelo backend Node) e esta função apenas
ajusta uma regressão linear e calcula o intervalo de predição.

Isto é estatística descritiva, não recomendação de investimento.
"""

from __future__ import annotations

import math
from typing import Literal
from dataclasses import dataclass
from datetime import date, timedelta

import numpy as np

MIN_POINTS = 20
REGRESSION_WINDOW = 60  # pregões
HISTORY_TO_RETURN = 120  # pregões exibidos no gráfico
Z_95 = 1.96
CONFIDENCE_LEVEL = 0.95
TREND_THRESHOLD_PERCENT = 1.5


class InsufficientHistoryError(ValueError):
    pass


@dataclass(frozen=True)
class ForecastResult:
    historical: list[tuple[date, float]]
    forecast: list[tuple[date, float, float, float]]  # data, previsto, mínimo, máximo
    trend: Literal["alta", "queda", "estável"]
    last_close: float
    last_date: date
    final_predicted: float
    change_percent: float
    slope_per_day: float
    r_squared: float
    sample_size: int


def clean_history(points: list[tuple[date, float]]) -> list[tuple[date, float]]:
    """Ordena por data, remove preços inválidos e mantém um ponto por dia."""
    by_day: dict[date, float] = {}
    for day, price in points:
        if price is None or not math.isfinite(price) or price <= 0:
            continue
        by_day[day] = float(price)
    return sorted(by_day.items(), key=lambda item: item[0])


def future_business_days(start: date, horizon_calendar_days: int) -> list[date]:
    """Dias úteis (seg–sex) após `start` dentro do horizonte em dias corridos."""
    days: list[date] = []
    for offset in range(1, horizon_calendar_days + 1):
        candidate = start + timedelta(days=offset)
        if candidate.weekday() < 5:
            days.append(candidate)
    return days


def linear_forecast(points: list[tuple[date, float]], horizon_days: int) -> ForecastResult:
    history = clean_history(points)
    if len(history) < MIN_POINTS:
        raise InsufficientHistoryError(
            f"São necessários pelo menos {MIN_POINTS} fechamentos diários para projetar; "
            f"recebemos {len(history)}."
        )

    window = history[-REGRESSION_WINDOW:]
    y = np.array([price for _, price in window], dtype=float)
    m = len(y)
    x = np.arange(m, dtype=float)

    slope, intercept = np.polyfit(x, y, 1)
    fitted = slope * x + intercept
    residuals = y - fitted
    sse = float(np.sum(residuals**2))
    sst = float(np.sum((y - y.mean()) ** 2))
    r_squared = 1.0 - sse / sst if sst > 0 else 0.0
    residual_std = math.sqrt(sse / (m - 2)) if m > 2 else 0.0
    x_mean = float(x.mean())
    sxx = float(np.sum((x - x_mean) ** 2))

    last_date, last_close = history[-1]
    forecast: list[tuple[date, float, float, float]] = []
    for step, day in enumerate(future_business_days(last_date, horizon_days), start=1):
        x_future = (m - 1) + step
        predicted = float(slope * x_future + intercept)
        # Intervalo de PREDIÇÃO da regressão (cresce com a distância da média de x)
        margin = Z_95 * residual_std * math.sqrt(1 + 1 / m + (x_future - x_mean) ** 2 / sxx)
        predicted_clamped = max(0.01, predicted)
        forecast.append(
            (
                day,
                round(predicted_clamped, 2),
                round(max(0.01, predicted - margin), 2),
                round(max(0.01, predicted + margin), 2),
            )
        )

    final_predicted = forecast[-1][1] if forecast else round(last_close, 2)
    change_percent = (final_predicted - last_close) / last_close * 100
    trend: Literal["alta", "queda", "estável"]
    if change_percent > TREND_THRESHOLD_PERCENT:
        trend = "alta"
    elif change_percent < -TREND_THRESHOLD_PERCENT:
        trend = "queda"
    else:
        trend = "estável"

    return ForecastResult(
        historical=[(day, round(price, 2)) for day, price in history[-HISTORY_TO_RETURN:]],
        forecast=forecast,
        trend=trend,
        last_close=round(last_close, 2),
        last_date=last_date,
        final_predicted=final_predicted,
        change_percent=round(change_percent, 2),
        slope_per_day=round(float(slope), 4),
        r_squared=round(r_squared, 4),
        sample_size=m,
    )
