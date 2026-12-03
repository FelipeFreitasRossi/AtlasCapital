"""Endpoint de previsão de preço (sobre histórico real enviado pelo cliente)."""

from fastapi import APIRouter, HTTPException

from app.forecast_logic import CONFIDENCE_LEVEL, InsufficientHistoryError, linear_forecast
from app.models import (
    ForecastPoint,
    ForecastRequest,
    ForecastResponse,
    ForecastStats,
    HistoricalPoint,
    now_iso,
)

router = APIRouter(prefix="/api/forecast", tags=["forecast"])


@router.post("", response_model=ForecastResponse)
def forecast_price(payload: ForecastRequest) -> ForecastResponse:
    try:
        result = linear_forecast(
            [(point.date, point.price) for point in payload.history],
            payload.horizonDays,
        )
    except InsufficientHistoryError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return ForecastResponse(
        ticker=payload.ticker,
        horizonDays=payload.horizonDays,
        method=(
            f"Regressão linear (mínimos quadrados) sobre os últimos {result.sample_size} "
            "fechamentos diários reais, com intervalo de predição de ~95%"
        ),
        generatedAt=now_iso(),
        historical=[HistoricalPoint(date=day.isoformat(), price=price) for day, price in result.historical],
        forecast=[
            ForecastPoint(date=day.isoformat(), predictedPrice=pred, lowerBound=low, upperBound=high)
            for day, pred, low, high in result.forecast
        ],
        trend=result.trend,
        stats=ForecastStats(
            lastClose=result.last_close,
            lastDate=result.last_date.isoformat(),
            finalPredicted=result.final_predicted,
            changePercent=result.change_percent,
            slopePerDay=result.slope_per_day,
            rSquared=result.r_squared,
            sampleSize=result.sample_size,
            confidenceLevel=CONFIDENCE_LEVEL,
        ),
    )
