"""
Endpoints de alertas. Todos exigem o token emitido pelo backend Node e só
enxergam os alertas do próprio usuário.

O antigo agendador (APScheduler) foi removido: ele reavaliava a cada 30s o
ÚLTIMO retrato enviado por QUALQUER usuário — misturando carteiras de
pessoas diferentes — e, como os preços daquele retrato não mudavam, não
acrescentava nada. A verificação acontece quando o app envia a carteira com
as cotações mais recentes (POST /api/alerts/check).
"""

from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.alerts_logic import evaluate
from app.alerts_store import AlertLimitError, AlertStore, DuplicateAlertError
from app.config import settings
from app.dependencies import get_current_user_id
from app.models import AlertCheckRequest, AlertCheckResponse, AlertCreate, AlertOut, now_iso

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


def get_store() -> AlertStore:
    return AlertStore(settings.ALERTS_DATA_FILE)


@router.get("", response_model=list[AlertOut])
def list_alerts(user_id: str = Depends(get_current_user_id), store: AlertStore = Depends(get_store)):
    return store.list_for_user(user_id)


@router.post("", response_model=AlertOut, status_code=status.HTTP_201_CREATED)
def add_alert(
    payload: AlertCreate,
    user_id: str = Depends(get_current_user_id),
    store: AlertStore = Depends(get_store),
):
    try:
        return store.create(user_id, payload)
    except DuplicateAlertError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except AlertLimitError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc


@router.delete("/{alert_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_alert(
    alert_id: str,
    user_id: str = Depends(get_current_user_id),
    store: AlertStore = Depends(get_store),
):
    if not store.delete(user_id, alert_id):
        raise HTTPException(status_code=404, detail="Alerta não encontrado.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{alert_id}/reset", response_model=AlertOut)
def reset_alert(
    alert_id: str,
    user_id: str = Depends(get_current_user_id),
    store: AlertStore = Depends(get_store),
):
    alert = store.reset(user_id, alert_id)
    if alert is None:
        raise HTTPException(status_code=404, detail="Alerta não encontrado.")
    return alert


@router.post("/check", response_model=AlertCheckResponse)
def check_alerts(
    payload: AlertCheckRequest,
    user_id: str = Depends(get_current_user_id),
    store: AlertStore = Depends(get_store),
):
    triggered = evaluate(store.list_for_user(user_id), payload)
    store.mark_triggered(user_id, triggered)
    all_alerts = store.list_for_user(user_id)
    return AlertCheckResponse(
        checkedAt=now_iso(),
        newlyTriggered=[alert for alert in all_alerts if alert.id in triggered],
        allAlerts=all_alerts,
    )
