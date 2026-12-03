// frontend/src/components/Toast/ToastStack.tsx
// Renderizado uma vez na raiz do app (inclusive nas telas de login), com
// região aria-live para leitores de tela.

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import styles from "./ToastStack.module.css";
import { dismissToast, subscribeToasts } from "./toastStore";
import type { ToastItem, ToastTone } from "./toastStore";

const ICONS: Record<ToastTone, typeof CheckCircle2> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

export function ToastStack() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => subscribeToasts(setToasts), []);

  return createPortal(
    <div className={styles.stack} aria-live="polite" aria-relevant="additions">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.tone];
        return (
          <div key={toast.id} className={`${styles.toast} ${styles[toast.tone]}`} role={toast.tone === "error" ? "alert" : "status"}>
            <Icon size={18} className={styles.icon} aria-hidden="true" />
            <div className={styles.content}>
              {toast.title && <strong className={styles.title}>{toast.title}</strong>}
              <span>{toast.message}</span>
            </div>
            <button className={styles.close} onClick={() => dismissToast(toast.id)} aria-label="Fechar aviso">
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
