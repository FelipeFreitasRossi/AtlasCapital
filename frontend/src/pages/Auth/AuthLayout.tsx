// frontend/src/pages/Auth/AuthLayout.tsx

import type { ReactNode } from "react";
import { Bell, FileText, LineChart, ShieldCheck, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { BrandLogo } from "../../components/Brand/BrandLogo";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import styles from "./AuthLayout.module.css";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

const HIGHLIGHTS = [
  { icon: LineChart, text: "Cotações reais e resultado de cada posição" },
  { icon: TrendingUp, text: "Gráficos de desempenho, alocação e projeções" },
  { icon: Bell, text: "Alertas personalizados sobre seus ativos" },
  { icon: FileText, text: "Relatórios em PDF, Excel e CSV" },
  { icon: ShieldCheck, text: "Senhas protegidas com bcrypt e sessão segura" },
];

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  useDocumentTitle(title);
  return (
    <div className={styles.screen}>
      <aside className={styles.panelBrand}>
        <BrandLogo size={42} />
        <p className={styles.brandTitle}>Sua carteira de investimentos, sob controle.</p>
        <ul className={styles.highlights}>
          {HIGHLIGHTS.map(({ icon: Icon, text }, index) => (
            <li className={styles.highlightItem} key={text} style={{ animationDelay: `${120 + index * 70}ms` }}>
              <span className={styles.highlightIcon} aria-hidden="true">
                <Icon size={17} />
              </span>
              {text}
            </li>
          ))}
        </ul>
        <nav className={styles.brandFooter} aria-label="Informações">
          <Link to="/sobre">Sobre</Link>
          <Link to="/documentacao">Documentação</Link>
        </nav>
      </aside>

      <main className={styles.panelForm}>
        <div className={styles.formCard}>
          <div className={styles.mobileBrand}>
            <BrandLogo size={36} />
          </div>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          {children}
          <div className={styles.footer}>{footer}</div>
        </div>
      </main>
    </div>
  );
}
