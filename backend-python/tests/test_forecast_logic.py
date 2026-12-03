from datetime import date, timedelta

import pytest

from app.forecast_logic import (
    InsufficientHistoryError,
    clean_history,
    future_business_days,
    linear_forecast,
)


def business_days(start: date, count: int) -> list[date]:
    days, current = [], start
    while len(days) < count:
        if current.weekday() < 5:
            days.append(current)
        current += timedelta(days=1)
    return days


def test_rejeita_historico_curto():
    points = [(date(2026, 1, 1) + timedelta(days=i), 10.0) for i in range(5)]
    with pytest.raises(InsufficientHistoryError):
        linear_forecast(points, 30)


def test_clean_history_ordena_remove_invalidos_e_deduplica():
    d = date(2026, 3, 2)
    cleaned = clean_history([(d + timedelta(1), 11.0), (d, 10.0), (d, 10.5), (d + timedelta(2), -1.0)])
    assert cleaned == [(d, 10.5), (d + timedelta(1), 11.0)]


def test_future_business_days_pula_fim_de_semana():
    friday = date(2026, 3, 6)
    days = future_business_days(friday, 7)
    assert all(day.weekday() < 5 for day in days)
    assert days[0] == date(2026, 3, 9)
    assert len(days) == 5


def test_tendencia_de_alta_em_serie_linear_crescente():
    days = business_days(date(2026, 1, 5), 60)
    points = [(day, 20.0 + 0.1 * i) for i, day in enumerate(days)]
    result = linear_forecast(points, 30)
    assert result.trend == "alta"
    assert result.r_squared == pytest.approx(1.0)
    assert result.slope_per_day == pytest.approx(0.1, abs=1e-6)
    assert result.last_close == pytest.approx(25.9)
    first_pred = result.forecast[0][1]
    assert first_pred == pytest.approx(26.0, abs=0.01)
    # Datas da projeção são posteriores ao último fechamento e sem fins de semana
    assert all(day > days[-1] and day.weekday() < 5 for day, *_ in result.forecast)


def test_intervalo_contem_previsao_e_alarga_com_o_tempo():
    days = business_days(date(2026, 1, 5), 80)
    noise = [0.3, -0.2, 0.1, -0.4, 0.25, -0.1, 0.05, -0.3]
    points = [(day, 50.0 + noise[i % len(noise)]) for i, day in enumerate(days)]
    result = linear_forecast(points, 90)
    assert result.trend == "estável"
    widths = [high - low for _, _, low, high in result.forecast]
    assert all(low <= pred <= high for _, pred, low, high in result.forecast)
    assert widths[-1] > widths[0]
    assert result.sample_size == 60
    assert len(result.historical) == 80
