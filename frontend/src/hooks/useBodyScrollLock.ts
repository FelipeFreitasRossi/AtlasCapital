// frontend/src/hooks/useBodyScrollLock.ts
// Trava o scroll do body com CONTADOR: com modais empilhados (calendário
// aberto sobre o formulário de ação), fechar o de cima não destrava a página
// enquanto o de baixo continua aberto — antes, cada modal limpava o overflow.

import { useEffect } from "react";

let locks = 0;
let previousOverflow = "";
let previousPaddingRight = "";

export function useBodyScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    if (locks === 0) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      previousOverflow = document.body.style.overflow;
      previousPaddingRight = document.body.style.paddingRight;
      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    locks += 1;
    return () => {
      locks -= 1;
      if (locks === 0) {
        document.body.style.overflow = previousOverflow;
        document.body.style.paddingRight = previousPaddingRight;
      }
    };
  }, [active]);
}
