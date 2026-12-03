"""
Modelos Pydantic (contratos da API). Os tipos do frontend em
frontend/src/types/aiFeatures.ts espelham estes modelos campo a campo.
"""

from datetime import date, datetime, timezone
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

MAX_STOCKS = 500
TICKER_PATTERN = r"^[A-Za-z0-9][A-Za-z0-9.\-]{0,11}$"


def now_iso() -> str:
    """Data/hora atual em UTC COM fuso (…+00:00).

    Antes era `datetime.utcnow().isoformat()` (sem fuso): o navegador
    interpretava como horário LOCAL e as datas apareciam deslocadas 3 horas.
    """
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


# ---------------------------------------------------------------------------
# Ação da carteira (enviada pelo frontend)
# ---------------------------------------------------------------------------
class StockInput(BaseModel):
    # O frontend envia campos extras (id, lucro calculado…); são ignorados.
    model_config = ConfigDict(extra="ignore")

    ticker: str = Field(min_length=1, max_length=12, pattern=TICKER_PATTERN)
    name: str = Field(default="", max_length=120)
    quantity: float = Field(gt=0, le=1_000_000_000)
    buyPrice: float = Field(gt=0, le=10_000_000)
    currentPrice: float = Field(gt=0, le=10_000_000)
    purchaseDate: str = ""  # AAAA-MM-DD (vazio em ativos simulados)

    @field_validator("ticker")
    @classmethod
    def _upper_ticker(cls, value: str) -> str:
        return value.strip().upper()


# Alias mantido por compatibilidade com os imports existentes.
StockIn = StockInput


# ---------------------------------------------------------------------------
# 1) Previsão de preço
# ---------------------------------------------------------------------------
HorizonDays = Literal[7, 30, 90]


class PricePoint(BaseModel):
    date: date
    price: float = Field(gt=0)


class ForecastRequest(BaseModel):
    ticker: str = Field(min_length=1, max_length=12, pattern=TICKER_PATTERN)
    horizonDays: HorizonDays = 30
    # Fechamentos REAIS (vindos do Yahoo Finance via backend Node).
    history: list[PricePoint] = Field(min_length=1, max_length=2000)

    @field_validator("ticker")
    @classmethod
    def _upper_ticker(cls, value: str) -> str:
        return value.strip().upper()


class HistoricalPoint(BaseModel):
    date: str
    price: float


class ForecastPoint(BaseModel):
    date: str
    predictedPrice: float
    lowerBound: float
    upperBound: float


class ForecastStats(BaseModel):
    lastClose: float
    lastDate: str
    finalPredicted: float
    changePercent: float
    slopePerDay: float
    rSquared: float
    sampleSize: int
    confidenceLevel: float


class ForecastResponse(BaseModel):
    ticker: str
    horizonDays: int
    method: str
    generatedAt: str
    historical: list[HistoricalPoint]
    forecast: list[ForecastPoint]
    trend: Literal["alta", "queda", "estável"]
    stats: ForecastStats


# ---------------------------------------------------------------------------
# 2) Diversificação
# ---------------------------------------------------------------------------
class SectorBreakdownItem(BaseModel):
    sector: str
    value: float
    percent: float


class DiversificationRequest(BaseModel):
    stocks: list[StockInput] = Field(max_length=MAX_STOCKS)


ConcentrationRisk = Literal["baixo", "médio", "alto"]


class DiversificationResponse(BaseModel):
    sectorBreakdown: list[SectorBreakdownItem]
    concentrationRisk: ConcentrationRisk
    topSector: Optional[str]
    unclassifiedPercent: float = 0.0
    suggestions: list[str]


# ---------------------------------------------------------------------------
# 3) Simulação "E se"
# ---------------------------------------------------------------------------
class PortfolioMetrics(BaseModel):
    investedValue: float
    currentValue: float
    profitLoss: float
    profitLossPercent: float
    concentrationRisk: ConcentrationRisk
    topSector: Optional[str]
    sectorBreakdown: list[SectorBreakdownItem]


class SimulationRequest(BaseModel):
    stocks: list[StockInput] = Field(max_length=MAX_STOCKS)
    action: Literal["buy", "sell"]
    ticker: str = Field(min_length=1, max_length=12, pattern=TICKER_PATTERN)
    name: str = Field(default="", max_length=120)
    quantity: float = Field(gt=0, le=1_000_000_000)
    price: float = Field(gt=0, le=10_000_000)
    currentPrice: Optional[float] = Field(default=None, gt=0, le=10_000_000)

    @field_validator("ticker")
    @classmethod
    def _upper_ticker(cls, value: str) -> str:
        return value.strip().upper()


class SimulationResponse(BaseModel):
    before: PortfolioMetrics
    after: PortfolioMetrics
    deltaCurrentValue: float
    deltaProfitLoss: float
    warning: Optional[str] = None


# ---------------------------------------------------------------------------
# 4) Alertas
# ---------------------------------------------------------------------------
AlertType = Literal[
    "price_drop_percent",
    "price_target_above",
    "price_target_below",
    "portfolio_value_above",
]

TICKER_ALERTS = ("price_drop_percent", "price_target_above", "price_target_below")


class AlertCreate(BaseModel):
    type: AlertType
    ticker: Optional[str] = Field(default=None, max_length=12, pattern=TICKER_PATTERN)
    thresholdPercent: Optional[float] = Field(default=None, gt=0, le=100)
    thresholdPrice: Optional[float] = Field(default=None, gt=0, le=10_000_000)
    thresholdValue: Optional[float] = Field(default=None, gt=0, le=100_000_000_000)

    @field_validator("ticker")
    @classmethod
    def _upper_ticker(cls, value: Optional[str]) -> Optional[str]:
        return value.strip().upper() if value else value

    @model_validator(mode="after")
    def _check_required_fields(self) -> "AlertCreate":
        if self.type in TICKER_ALERTS and not self.ticker:
            raise ValueError("Este tipo de alerta exige um ativo.")
        if self.type == "price_drop_percent" and self.thresholdPercent is None:
            raise ValueError("Informe o percentual de queda.")
        if self.type in ("price_target_above", "price_target_below") and self.thresholdPrice is None:
            raise ValueError("Informe o preço alvo.")
        if self.type == "portfolio_value_above" and self.thresholdValue is None:
            raise ValueError("Informe o valor de patrimônio alvo.")

        # Mantém só o campo relevante para o tipo escolhido.
        if self.type != "price_drop_percent":
            self.thresholdPercent = None
        if self.type not in ("price_target_above", "price_target_below"):
            self.thresholdPrice = None
        if self.type != "portfolio_value_above":
            self.thresholdValue = None
        if self.type == "portfolio_value_above":
            self.ticker = None
        return self


class AlertOut(BaseModel):
    id: str
    type: AlertType
    ticker: Optional[str] = None
    thresholdPercent: Optional[float] = None
    thresholdPrice: Optional[float] = None
    thresholdValue: Optional[float] = None
    createdAt: str
    triggered: bool = False
    triggeredAt: Optional[str] = None
    message: Optional[str] = None


class AlertCheckRequest(BaseModel):
    stocks: list[StockInput] = Field(max_length=MAX_STOCKS)
    totalPortfolioValue: float = Field(ge=0)


class AlertCheckResponse(BaseModel):
    checkedAt: str
    newlyTriggered: list[AlertOut]
    allAlerts: list[AlertOut]
