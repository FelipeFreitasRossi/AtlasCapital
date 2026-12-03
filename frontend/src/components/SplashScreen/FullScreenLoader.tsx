// frontend/src/components/SplashScreen/FullScreenLoader.tsx
// Carregamento de tela cheia (sessão sendo verificada, página lazy).

import styles from "./SplashScreen.module.css";

export function FullScreenLoader({ label = "Carregando..." }: { label?: string }) {
  return (
    <div className={styles.loader} role="status" aria-live="polite">
      <span className={styles.loaderRing} aria-hidden="true" />
      <span className={styles.loaderLabel}>{label}</span>
    </div>
  );
}
