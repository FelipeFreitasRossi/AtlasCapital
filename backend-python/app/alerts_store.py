"""
Armazenamento dos alertas em arquivo JSON, agora ISOLADO POR USUÁRIO.

Cada registro guarda o `userId` do dono. Alertas antigos (criados antes desta
refatoração, sem dono) são preservados no arquivo, mas não aparecem para
ninguém — não há como saber a quem pertencem.

Limitação conhecida: em hospedagens com disco efêmero (ex.: plano gratuito do
Render) o arquivo é perdido a cada novo deploy/reinício. Aponte
ALERTS_DATA_FILE para um disco persistente ou migre para o MongoDB.
"""

from __future__ import annotations

import json
import os
import tempfile
import threading
import uuid
from pathlib import Path
from typing import Any

from app.models import AlertCreate, AlertOut, now_iso

MAX_ALERTS_PER_USER = 100

_lock = threading.RLock()


class AlertLimitError(ValueError):
    pass


class DuplicateAlertError(ValueError):
    pass


class AlertStore:
    def __init__(self, path: Path):
        self.path = Path(path)

    # -- arquivo -------------------------------------------------------------
    def _read_raw(self) -> list[dict[str, Any]]:
        if not self.path.exists():
            return []
        try:
            data = json.loads(self.path.read_text(encoding="utf-8") or "[]")
        except json.JSONDecodeError as exc:
            # Não sobrescrevemos um arquivo corrompido silenciosamente.
            raise RuntimeError(f"Arquivo de alertas corrompido: {self.path}") from exc
        return data if isinstance(data, list) else []

    def _write_raw(self, records: list[dict[str, Any]]) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        # Escrita atômica: grava em arquivo temporário e troca de uma vez.
        fd, tmp_path = tempfile.mkstemp(dir=self.path.parent, prefix=".alerts-", suffix=".json")
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                json.dump(records, handle, indent=2, ensure_ascii=False)
            os.replace(tmp_path, self.path)
        except BaseException:
            Path(tmp_path).unlink(missing_ok=True)
            raise

    @staticmethod
    def _to_out(record: dict[str, Any]) -> AlertOut:
        return AlertOut(**{key: value for key, value in record.items() if key != "userId"})

    # -- operações -----------------------------------------------------------
    def list_for_user(self, user_id: str) -> list[AlertOut]:
        with _lock:
            records = [r for r in self._read_raw() if r.get("userId") == user_id]
        records.sort(key=lambda r: r.get("createdAt") or "", reverse=True)
        return [self._to_out(r) for r in records]

    def create(self, user_id: str, data: AlertCreate) -> AlertOut:
        with _lock:
            records = self._read_raw()
            mine = [r for r in records if r.get("userId") == user_id]
            if len(mine) >= MAX_ALERTS_PER_USER:
                raise AlertLimitError(f"Limite de {MAX_ALERTS_PER_USER} alertas atingido.")

            payload = data.model_dump()
            for record in mine:
                same = all(record.get(key) == value for key, value in payload.items())
                if same and not record.get("triggered"):
                    raise DuplicateAlertError("Você já tem um alerta ativo idêntico a este.")

            record = {
                **payload,
                "id": uuid.uuid4().hex,
                "userId": user_id,
                "createdAt": now_iso(),
                "triggered": False,
                "triggeredAt": None,
                "message": None,
            }
            records.append(record)
            self._write_raw(records)
        return self._to_out(record)

    def delete(self, user_id: str, alert_id: str) -> bool:
        with _lock:
            records = self._read_raw()
            remaining = [r for r in records if not (r.get("id") == alert_id and r.get("userId") == user_id)]
            if len(remaining) == len(records):
                return False
            self._write_raw(remaining)
        return True

    def reset(self, user_id: str, alert_id: str) -> AlertOut | None:
        """Reativa um alerta já disparado."""
        with _lock:
            records = self._read_raw()
            for record in records:
                if record.get("id") == alert_id and record.get("userId") == user_id:
                    record.update({"triggered": False, "triggeredAt": None, "message": None})
                    self._write_raw(records)
                    return self._to_out(record)
        return None

    def mark_triggered(self, user_id: str, triggered: dict[str, str]) -> None:
        """Marca como disparados os alertas `{id: mensagem}` do usuário."""
        if not triggered:
            return
        with _lock:
            records = self._read_raw()
            timestamp = now_iso()
            for record in records:
                if record.get("userId") == user_id and record.get("id") in triggered and not record.get("triggered"):
                    record.update(
                        {"triggered": True, "triggeredAt": timestamp, "message": triggered[record["id"]]}
                    )
            self._write_raw(records)
