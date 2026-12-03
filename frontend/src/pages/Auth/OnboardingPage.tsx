// frontend/src/pages/Auth/OnboardingPage.tsx
// Boas-vindas na primeira visita. Usa navegação do React Router (antes:
// window.location.href, que recarregava a página e entrava em loop).

import { useEffect, useState } from "react";
import type { KeyboardEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, BellRing, Check, LineChart, Wallet, Wand2 } from "lucide-react";
import { useOnboarding } from "../../hooks/useOnboarding";
import { useAuth } from "../../context/AuthContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { BrandLogo } from "../../components/Brand/BrandLogo";
import { Button, cx } from "../../components/ui";
import styles from "./OnboardingPage.module.css";

const SLIDES = [
  {
    icon: Wallet,
    title: "Monte sua carteira",
    description: "Cadastre suas ações com quantidade, preço e data de compra. As cotações são buscadas automaticamente.",
  },
  {
    icon: LineChart,
    title: "Acompanhe o desempenho",
    description: "Veja o resultado de cada posição, a alocação do patrimônio e a diversificação por setor em gráficos claros.",
  },
  {
    icon: Wand2,
    title: "Simule e projete",
    description: "Teste compras e vendas antes de operar e veja projeções estatísticas baseadas em preços reais.",
  },
  {
    icon: BellRing,
    title: "Receba alertas e relatórios",
    description: "Crie alertas de preço e patrimônio e exporte relatórios em PDF, Excel ou CSV quando precisar.",
  },
];

export function OnboardingPage() {
  const { user } = useAuth();
  const { hasSeenOnboarding, markOnboardingAsSeen } = useOnboarding();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  useDocumentTitle("Boas-vindas");

  const isLast = index === SLIDES.length - 1;
  const slide = SLIDES[index];
  const Icon = slide.icon;

  useEffect(() => {
    document.getElementById("onboarding-next")?.focus();
  }, []);

  if (hasSeenOnboarding) return <Navigate to="/" replace />;

  function finish() {
    markOnboardingAsSeen();
    navigate("/", { replace: true });
  }

  function goTo(next: number) {
    if (next < 0 || next >= SLIDES.length) return;
    setDirection(next > index ? 1 : -1);
    setIndex(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") goTo(index + 1);
    if (event.key === "ArrowLeft") goTo(index - 1);
  }

  return (
    <div className={styles.screen} onKeyDown={handleKeyDown}>
      <div className={styles.card}>
        <div className={styles.top}>
          <BrandLogo size={32} />
          <button type="button" className={styles.skip} onClick={finish}>
            Pular
          </button>
        </div>

        {index === 0 && user && <p className={styles.greeting}>Olá, {user.name.split(" ")[0]}! 👋</p>}

        <section
          key={index}
          className={cx(styles.slide, direction === 1 ? styles.fromRight : styles.fromLeft)}
          aria-live="polite"
          aria-roledescription="slide"
          aria-label={`${index + 1} de ${SLIDES.length}`}
        >
          <span className={styles.iconRing} aria-hidden="true">
            <Icon size={34} />
          </span>
          <h1 className={styles.title}>{slide.title}</h1>
          <p className={styles.description}>{slide.description}</p>
        </section>

        <div className={styles.dots} role="group" aria-label="Etapas das boas-vindas">
          {SLIDES.map((item, i) => (
            <button
              key={item.title}
              type="button"
              className={cx(styles.dot, i === index && styles.dotActive)}
              onClick={() => goTo(i)}
              aria-label={`Ir para a etapa ${i + 1}: ${item.title}`}
              aria-current={i === index ? "step" : undefined}
            />
          ))}
        </div>

        <div className={styles.actions}>
          <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => goTo(index - 1)} disabled={index === 0}>
            Voltar
          </Button>
          <Button
            id="onboarding-next"
            variant="primary"
            iconRight={isLast ? <Check size={16} /> : <ArrowRight size={16} />}
            onClick={() => (isLast ? finish() : goTo(index + 1))}
          >
            {isLast ? "Começar" : "Próximo"}
          </Button>
        </div>
      </div>
    </div>
  );
}
