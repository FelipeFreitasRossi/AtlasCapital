// frontend/src/components/ui/Card.tsx

import type { HTMLAttributes, ReactNode } from "react";
import styles from "./Card.module.css";
import { cx } from "./cx";

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: "section" | "div" | "article";
  padded?: boolean;
  interactive?: boolean;
}

export function Card({ as: Tag = "section", padded = true, interactive = false, className, children, ...rest }: CardProps) {
  return (
    <Tag className={cx(styles.card, padded && styles.padded, interactive && styles.interactive, className)} {...rest}>
      {children}
    </Tag>
  );
}

interface CardHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  titleId?: string;
}

export function CardHeader({ title, subtitle, icon, actions, titleId }: CardHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.headingGroup}>
        {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
        <div className={styles.headingText}>
          <h2 className={styles.title} id={titleId}>{title}</h2>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
