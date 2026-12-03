// frontend/src/components/ui/Skeleton.tsx
// Placeholder animado exibido enquanto os dados carregam.

import type { CSSProperties } from "react";
import styles from "./Skeleton.module.css";
import { cx } from "./cx";

interface SkeletonProps {
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  radius?: CSSProperties["borderRadius"];
  className?: string;
}

export function Skeleton({ width = "100%", height = 14, radius, className }: SkeletonProps) {
  return <span className={cx(styles.skeleton, className)} style={{ width, height, borderRadius: radius }} aria-hidden="true" />;
}

/** Bloco de carregamento com texto acessível para leitores de tela. */
export function LoadingBlock({ label = "Carregando...", lines = 3 }: { label?: string; lines?: number }) {
  return (
    <div className={styles.block} role="status" aria-live="polite">
      <span className="visually-hidden">{label}</span>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} width={`${100 - index * 14}%`} height={index === 0 ? 18 : 12} />
      ))}
    </div>
  );
}
