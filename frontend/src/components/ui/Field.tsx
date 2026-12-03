// frontend/src/components/ui/Field.tsx
// Campo de formulário: rótulo associado, dica, mensagem de erro anunciada
// e ligação aria-describedby/aria-invalid com o controle.

import { cloneElement, isValidElement, useId } from "react";
import type { ReactElement, ReactNode } from "react";
import styles from "./Field.module.css";
import { cx } from "./cx";

interface FieldProps {
  label: ReactNode;
  children: ReactElement<Record<string, unknown>>;
  error?: string;
  hint?: ReactNode;
  id?: string;
  className?: string;
  /** Rótulo visualmente oculto (mas lido por leitores de tela). */
  hideLabel?: boolean;
}

export function Field({ label, children, error, hint, id, className, hideLabel = false }: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? (children.props.id as string | undefined) ?? generatedId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const control = isValidElement(children)
    ? cloneElement(children, {
        id: controlId,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })
    : children;

  return (
    <div className={cx(styles.field, className)}>
      <label className={cx(styles.label, hideLabel && "visually-hidden")} htmlFor={controlId}>
        {label}
      </label>
      {control}
      {hint && !error && <p className={styles.hint} id={hintId}>{hint}</p>}
      {error && (
        <p className={styles.error} id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Classe base dos inputs (usar em <input>, <select>, <textarea>). */
export const inputClassName = styles.input;
export const inputErrorClassName = styles.inputError;
