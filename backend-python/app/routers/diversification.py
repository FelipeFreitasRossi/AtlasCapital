"""
Endpoint de dica de diversificação (regra de negócio, não é IA):
1. Classifica cada ação em um setor conhecido (app/sectors.py).
2. Soma quanto do patrimônio está em cada setor.
3. Sinaliza concentração (>= 45% alto, >= 28% médio) entre os setores
   identificados e informa quanto da carteira ficou sem classificação.
"""

from fastapi import APIRouter

from app.models import DiversificationRequest, DiversificationResponse
from app.portfolio_logic import (
    build_diversification_suggestions,
    classify_concentration_risk,
    compute_sector_breakdown,
    unclassified_percent,
)

router = APIRouter(prefix="/api/diversification", tags=["diversification"])


@router.post("", response_model=DiversificationResponse)
def get_diversification_tip(payload: DiversificationRequest) -> DiversificationResponse:
    breakdown = compute_sector_breakdown(payload.stocks)
    risk, top_sector = classify_concentration_risk(breakdown)
    return DiversificationResponse(
        sectorBreakdown=breakdown,
        concentrationRisk=risk,
        topSector=top_sector,
        unclassifiedPercent=unclassified_percent(breakdown),
        suggestions=build_diversification_suggestions(breakdown, risk, top_sector),
    )
