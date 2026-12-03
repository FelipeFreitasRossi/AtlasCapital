"""
Endpoint de Simulação "E se": recebe a carteira atual + uma operação
hipotética e devolve as métricas ANTES e DEPOIS. Nada é gravado.
"""

from fastapi import APIRouter, HTTPException

from app.models import SimulationRequest, SimulationResponse
from app.simulation_logic import SimulationError, simulate

router = APIRouter(prefix="/api/simulate", tags=["simulation"])


@router.post("", response_model=SimulationResponse)
def simulate_operation(payload: SimulationRequest) -> SimulationResponse:
    try:
        return simulate(payload)
    except SimulationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
