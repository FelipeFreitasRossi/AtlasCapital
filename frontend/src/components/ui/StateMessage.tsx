// frontend/src/components/ui/StateMessage.tsx
// Estados vazios e de erro padronizados (antes cada tela tinha o seu).

import type { ReactNode } from "react";
import { AlertTriangle, Inbox } from "lucide-react";
import { Button } from "./Button";
import styles from "./StateMessage.module.css";
import { cx } from "./cx";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}

export function EmptyState({ icon, title, description, action, compact = false }: EmptyStateProps) {
  return (
    <div className={cx(styles.state, compact && styles.compact)}>
      <span className={styles.icon} aria-hidden="true">{icon ?? <Inbox size={22} />}</span>
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.description}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  compact?: boolean;
}

export function ErrorState({ title = "Não foi possível carregar", message, onRetry, isRetrying, compact = false }: ErrorStateProps) {
  return (
    <div className={cx(styles.state, styles.error, compact && styles.compact)} role="alert">
      <span className={styles.icon} aria-hidden="true"><AlertTriangle size={22} /></span>
      <p className={styles.title}>{title}</p>
      <p className={styles.description}>{message}</p>
      {onRetry && (
        <div className={styles.action}>
          <Button size="sm" onClick={onRetry} isLoading={isRetrying} loadingText="Tentando...">
            Tentar novamente
          </Button>
        </div>
      )}
    </div>
  );
}

export function InlineAlert({ tone = "error", children }: { tone?: "error" | "success" | "warning" | "info"; children: ReactNode }) {
  return (
    <div className={cx(styles.inline, styles[`inline_${tone}`])} role={tone === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}
