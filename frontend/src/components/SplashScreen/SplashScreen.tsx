// frontend/src/components/SplashScreen/SplashScreen.tsx
// Abertura da marca, uma vez por sessão do navegador. Agora em CSS puro
// (sem GSAP), mais curta e pulada para quem prefere menos movimento.

import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "../Brand/BrandLogo";
import { prefersReducedMotion } from "../../hooks/useReducedMotion";
import styles from "./SplashScreen.module.css";

interface SplashScreenProps {
  isReady: boolean;
  onFinished: () => void;
}

const MIN_DISPLAY_MS = 1100;
const MAX_DISPLAY_MS = 4000;
const EXIT_MS = 380;

export function SplashScreen({ isReady, onFinished }: SplashScreenProps) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const finishedRef = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  function finish() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setIsLeaving(true);
    window.setTimeout(() => onFinishedRef.current(), EXIT_MS);
  }

  useEffect(() => {
    if (prefersReducedMotion()) {
      finishedRef.current = true;
      onFinishedRef.current();
      return;
    }
    const minTimer = window.setTimeout(() => setMinElapsed(true), MIN_DISPLAY_MS);
    // Nunca prende o usuário: segue para o app mesmo se algo demorar.
    const maxTimer = window.setTimeout(finish, MAX_DISPLAY_MS);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  useEffect(() => {
    if (minElapsed && isReady) finish();
  }, [minElapsed, isReady]);

  return (
    <div className={`${styles.splash} ${isLeaving ? styles.leaving : ""}`} role="status" aria-label="Carregando AtlasCapital">
      <div className={styles.content}>
        <div className={styles.logo}>
          <BrandLogo size={72} showName={false} />
        </div>
        <div className={styles.brandName}>AtlasCapital</div>
        <div className={styles.tagline}>Gestão inteligente da sua carteira</div>
        <div className={styles.progressTrack}>
          <div className={styles.progressFill} />
        </div>
      </div>
    </div>
  );
}
