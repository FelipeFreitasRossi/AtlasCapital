// frontend/src/hooks/useInView.ts
// IntersectionObserver em forma de hook. Substitui o ScrollTrigger do GSAP:
// com o GSAP, seções que nunca chegavam a 85% da altura da tela (páginas
// curtas em monitores grandes) ficavam invisíveis para sempre.
//
// Devolve um "callback ref": funciona mesmo quando o elemento só aparece
// depois (ex.: gráfico renderizado após os dados carregarem).

import { useCallback, useEffect, useState } from "react";

interface Options {
  /** Dispara só na primeira vez que entra na tela (padrão: true). */
  once?: boolean;
  rootMargin?: string;
  threshold?: number;
}

export function useInView<T extends Element>({ once = true, rootMargin = "0px 0px -8% 0px", threshold = 0.08 }: Options = {}) {
  const [node, setNode] = useState<T | null>(null);
  const [inView, setInView] = useState(false);
  const ref = useCallback((element: T | null) => setNode(element), []);

  useEffect(() => {
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin, threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, once, rootMargin, threshold]);

  return { ref, inView };
}
