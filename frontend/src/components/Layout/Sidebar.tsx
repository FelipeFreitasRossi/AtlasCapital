// frontend/src/components/Layout/Sidebar.tsx
// Navegação lateral: coluna fixa no desktop, gaveta no celular/tablet.

import { useEffect, useRef } from "react";
import { LogIn, LogOut, Plus, UserPlus, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import styles from "./Sidebar.module.css";
import { NAV_GROUPS } from "./navigation";
import { BrandLogo } from "../Brand/BrandLogo";
import { Button } from "../ui";
import { useAuth } from "../../context/AuthContext";
import { useBodyScrollLock } from "../../hooks/useBodyScrollLock";
import { useMediaQuery } from "../../hooks/useMediaQuery";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onAddStock?: () => void;
}

export function Sidebar({ isOpen, onClose, onAddStock }: SidebarProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const closeRef = useRef<HTMLButtonElement>(null);
  const isDrawerOpen = isOpen && !isDesktop;

  useBodyScrollLock(isDrawerOpen);

  useEffect(() => {
    if (!isDrawerOpen) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isDrawerOpen, onClose]);

  function handleLogout() {
    onClose();
    logout();
    navigate("/login", { replace: true });
  }

  const groups = NAV_GROUPS.filter((group) => !group.private || isAuthenticated);

  return (
    <>
      <div
        className={`${styles.overlay} ${isDrawerOpen ? styles.overlayVisible : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id="app-sidebar"
        className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ""}`}
        aria-label="Menu principal"
      >
        <div className={styles.brandRow}>
          <Link to="/" className={styles.brandLink} onClick={onClose}>
            <BrandLogo size={38} />
          </Link>
          <button ref={closeRef} className={styles.closeButton} onClick={onClose} aria-label="Fechar menu">
            <X size={20} />
          </button>
        </div>

        {isAuthenticated && onAddStock && (
          <Button
            variant="primary"
            fullWidth
            icon={<Plus size={18} />}
            onClick={() => {
              onClose();
              onAddStock();
            }}
            className={styles.addButton}
          >
            Nova ação
          </Button>
        )}

        <nav className={styles.nav} aria-label="Seções">
          {groups.map((group) => (
            <div key={group.title} className={styles.group}>
              <span className={styles.groupTitle}>{group.title}</span>
              <ul className={styles.list}>
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end}
                      onClick={onClose}
                      className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
                    >
                      <Icon size={18} aria-hidden="true" />
                      <span>{label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className={styles.spacer} />

        {isAuthenticated && user ? (
          <div className={styles.userBlock}>
            <div className={styles.userAvatar} aria-hidden="true">
              {user.name.trim().charAt(0).toUpperCase() || "?"}
            </div>
            <div className={styles.userInfo}>
              <div className={styles.userName} title={user.name}>{user.name}</div>
              <div className={styles.userEmail} title={user.email}>{user.email}</div>
            </div>
            <button className={styles.logoutButton} onClick={handleLogout} aria-label="Sair da conta" title="Sair">
              <LogOut size={17} />
            </button>
          </div>
        ) : (
          <div className={styles.guestActions}>
            <Link to="/login" className={styles.guestLink} onClick={onClose}>
              <LogIn size={16} aria-hidden="true" /> Entrar
            </Link>
            <Link to="/register" className={`${styles.guestLink} ${styles.guestPrimary}`} onClick={onClose}>
              <UserPlus size={16} aria-hidden="true" /> Criar conta
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
