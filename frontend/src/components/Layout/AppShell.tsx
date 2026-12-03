// frontend/src/components/Layout/AppShell.tsx
// Estrutura das páginas: sidebar + topo (mobile) + conteúdo + rodapé.
// Usado tanto na área logada quanto nas páginas públicas (Sobre, Docs).

import { Suspense, useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { Footer } from "../Footer/Footer";
import { ScrollProgress } from "../ScrollProgress/ScrollProgress";
import { FullScreenLoader } from "../SplashScreen/FullScreenLoader";
import styles from "./AppShell.module.css";

interface AppShellProps {
  children: ReactNode;
  onAddStock?: () => void;
}

export function AppShell({ children, onAddStock }: AppShellProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  // Ao trocar de página: fecha o menu e volta ao topo (antes a nova página
  // abria na posição de scroll da anterior).
  useEffect(() => {
    setIsMenuOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname]);

  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <ScrollProgress />
      <Sidebar isOpen={isMenuOpen} onClose={closeMenu} onAddStock={onAddStock} />

      <div className={styles.mainColumn}>
        <TopBar onOpenMenu={() => setIsMenuOpen(true)} isMenuOpen={isMenuOpen} onAddStock={onAddStock} />
        <main id="conteudo" className={styles.content} tabIndex={-1}>
          {/* key reinicia a animação de entrada a cada troca de rota */}
          <div key={location.pathname} className={styles.pageTransition}>
            <Suspense fallback={<FullScreenLoader />}>{children}</Suspense>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}
