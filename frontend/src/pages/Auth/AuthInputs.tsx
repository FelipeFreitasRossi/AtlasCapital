// frontend/src/pages/Auth/AuthInputs.tsx
// Campos com ícone e o campo de senha com "mostrar/ocultar" e aviso de Caps Lock.

import { forwardRef, useState } from "react";
import type { InputHTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { cx, inputClassName } from "../../components/ui";
import styles from "./AuthForm.module.css";

interface IconInputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon: ReactNode;
}

export const IconInput = forwardRef<HTMLInputElement, IconInputProps>(function IconInput({ icon, className, ...rest }, ref) {
  return (
    <div className={styles.inputWrapper}>
      <span className={styles.inputIcon} aria-hidden="true">{icon}</span>
      <input ref={ref} className={cx(inputClassName, styles.withIcon, className)} {...rest} />
    </div>
  );
});

export const PasswordInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function PasswordInput(
  { className, onKeyUp, ...rest },
  ref,
) {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLock(event.getModifierState?.("CapsLock") ?? false);
    onKeyUp?.(event);
  }

  return (
    <>
      <div className={styles.inputWrapper}>
        <span className={styles.inputIcon} aria-hidden="true"><Lock size={17} /></span>
        <input
          ref={ref}
          type={visible ? "text" : "password"}
          className={cx(inputClassName, styles.withIcon, styles.withToggle, className)}
          onKeyUp={handleKey}
          spellCheck={false}
          {...rest}
        />
        <button
          type="button"
          className={styles.toggleVisibility}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {capsLock && <span className={styles.capsLock} role="status">Caps Lock está ativado.</span>}
    </>
  );
});
