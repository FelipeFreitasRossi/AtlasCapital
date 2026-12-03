// frontend/src/components/ui/SegmentedControl.tsx
// Grupo de opções exclusivas (comprar/vender, 7/30/90 dias) com semântica de
// radiogroup e navegação por setas.

import { useId, useRef } from "react";
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import styles from "./SegmentedControl.module.css";
import { cx } from "./cx";

export interface SegmentOption<T extends string | number> {
  value: T;
  label: ReactNode;
  tone?: "positive" | "negative";
}

interface SegmentedControlProps<T extends string | number> {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  fullWidth?: boolean;
  size?: "sm" | "md";
}

export function SegmentedControl<T extends string | number>({
  label,
  options,
  value,
  onChange,
  fullWidth = false,
  size = "md",
}: SegmentedControlProps<T>) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div
      className={cx(styles.group, fullWidth && styles.fullWidth, styles[size])}
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      style={{ "--segments": options.length, "--active-index": selectedIndex } as CSSProperties}
    >
      <span id={`${id}-label`} className="visually-hidden">{label}</span>
      <span
        className={cx(styles.indicator, options[selectedIndex]?.tone && styles[options[selectedIndex].tone!])}
        aria-hidden="true"
      />
      {options.map((option, index) => {
        const isActive = option.value === value;
        return (
          <button
            key={String(option.value)}
            ref={(el: HTMLButtonElement | null) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isActive ? 0 : -1}
            className={cx(styles.option, isActive && styles.active)}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
