// frontend/src/components/Reveal/Reveal.tsx
// Faz a seção surgir (fade + leve deslocamento) quando entra na tela.
// Implementado com IntersectionObserver + transição CSS (antes: GSAP
// ScrollTrigger, que ignorava "reduzir movimento" e podia deixar conteúdo
// invisível em páginas curtas).

import type { CSSProperties, ReactNode } from "react";
import { useInView } from "../../hooks/useInView";
import styles from "./Reveal.module.css";

type RevealDirection = "up" | "left" | "right" | "none";

interface RevealProps {
  children: ReactNode;
  direction?: RevealDirection;
  /** Atraso em segundos (compatível com o uso anterior). */
  delay?: number;
  className?: string;
}

export function Reveal({ children, direction = "up", delay = 0, className }: RevealProps) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`${styles.reveal} ${styles[direction]} ${inView ? styles.visible : ""} ${className ?? ""}`}
      style={{ "--reveal-delay": `${Math.min(delay, 0.6)}s` } as CSSProperties}
    >
      {children}
    </div>
  );
}
