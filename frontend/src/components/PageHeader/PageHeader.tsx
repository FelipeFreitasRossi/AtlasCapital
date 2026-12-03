// frontend/src/components/PageHeader/PageHeader.tsx
// Título da página (h1 real, para a hierarquia de títulos), subtítulo e
// ações. Mantém o parallax discreto original, agora sem GSAP e desligado
// quando o usuário prefere menos movimento.

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { prefersReducedMotion } from "../../hooks/useReducedMotion";
import styles from "./PageHeader.module.css";

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  eyebrow?: string;
}

export function PageHeader({ title, subtitle, actions, eyebrow }: PageHeaderProps) {
  const textRef = useRef<HTMLDivElement>(null);
  useDocumentTitle(title);

  useEffect(() => {
    const element = textRef.current;
    if (!element || prefersReducedMotion()) return;
    let frame = 0;
    function update() {
      frame = 0;
      if (!element) return;
      const offset = Math.min(window.scrollY, 240);
      element.style.transform = `translate3d(0, ${offset * 0.12}px, 0)`;
      element.style.opacity = String(1 - offset / 600);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      element.style.transform = "";
      element.style.opacity = "";
    };
  }, []);

  return (
    <header className={styles.header}>
      <div className={styles.text} ref={textRef}>
        {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
        <h1 className={styles.title}>{title}</h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
