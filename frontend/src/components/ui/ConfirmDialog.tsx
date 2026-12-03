// frontend/src/components/ui/ConfirmDialog.tsx
// Substitui o window.confirm (que bloqueia a página e não segue o visual).

import { useRef } from "react";
import type { ReactNode } from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  isConfirming?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel = "Confirmar",
  tone = "danger",
  isConfirming = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      size="sm"
      dismissible={!isConfirming}
      initialFocusRef={cancelRef}
      footer={
        <>
          <Button ref={cancelRef} variant="ghost" onClick={onCancel} disabled={isConfirming}>
            Cancelar
          </Button>
          <Button variant={tone} onClick={onConfirm} isLoading={isConfirming} loadingText="Aguarde...">
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div style={{ color: "var(--text-secondary)", fontSize: "var(--text-base)" }}>{description}</div>
    </Modal>
  );
}
