// frontend/src/components/Brand/BrandLogo.tsx
// Logo + nome da marca. Antes a mesma <img> (com estilos diferentes) era
// repetida em seis lugares.

import { useState } from "react";
import { BRAND_LOGO_URL } from "../../services/apiConfig";
import styles from "./BrandLogo.module.css";

interface BrandLogoProps {
  size?: number;
  showName?: boolean;
  className?: string;
}

export function BrandLogo({ size = 36, showName = true, className }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`${styles.brand} ${className ?? ""}`}>
      <span className={styles.mark} style={{ width: size, height: size }}>
        {failed ? (
          <span className={styles.fallback} aria-hidden="true">AC</span>
        ) : (
          <img
            src={BRAND_LOGO_URL}
            alt=""
            width={size}
            height={size}
            className={styles.image}
            onError={() => setFailed(true)}
            decoding="async"
          />
        )}
      </span>
      {showName ? <span className={styles.name}>AtlasCapital</span> : <span className="visually-hidden">AtlasCapital</span>}
    </span>
  );
}
