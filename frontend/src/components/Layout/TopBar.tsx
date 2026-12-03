// frontend/src/components/Layout/TopBar.tsx
// Barra superior do celular/tablet (no desktop a sidebar fica fixa).

import { useEffect, useState } from "react";
import { Menu, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { BrandLogo } from "../Brand/BrandLogo";
import styles from "./Sidebar.module.css";

interface TopBarProps {
  onOpenMenu: () => void;
  isMenuOpen: boolean;
  onAddStock?: () => void;
}

export function TopBar({ onOpenMenu, isMenuOpen, onAddStock }: TopBarProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    let frame = 0;
    function handleScroll() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setIsScrolled(window.scrollY > 8));
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <header className={`${styles.topBar} ${isScrolled ? styles.topBarScrolled : ""}`}>
      <button
        className={styles.menuButton}
        onClick={onOpenMenu}
        aria-label="Abrir menu"
        aria-controls="app-sidebar"
        aria-expanded={isMenuOpen}
      >
        <Menu size={20} />
      </button>
      <Link to="/" className={styles.topBarBrand}>
        <BrandLogo size={30} />
      </Link>
      {onAddStock ? (
        <button className={styles.menuButton} onClick={onAddStock} aria-label="Nova ação">
          <Plus size={20} />
        </button>
      ) : (
        <span className={styles.topBarSpacer} aria-hidden="true" />
      )}
    </header>
  );
}
