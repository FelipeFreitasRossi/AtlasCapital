// frontend/src/pages/Sobre/SobrePage.tsx

import { BarChart, Bell, Code2, FileText, FolderGit2, Layers, ShieldCheck, Target, TrendingUp, Wand2 } from "lucide-react";
import { PageHeader } from "../../components/PageHeader/PageHeader";
import { Reveal } from "../../components/Reveal/Reveal";
import { Card } from "../../components/ui";
import { REPOSITORY_URL } from "../../services/apiConfig";
import styles from "../ContentPage.module.css";

const FEATURES = [
  { icon: BarChart, title: "Dashboard", text: "Patrimônio, resultado, variação do dia, alocação e resultado por ativo." },
  { icon: TrendingUp, title: "Previsão", text: "Projeção estatística sobre fechamentos reais, com intervalo de confiança." },
  { icon: Wand2, title: "Simulação", text: "O impacto de uma compra ou venda antes de operar." },
  { icon: Bell, title: "Alertas", text: "Avisos de queda, preço-alvo e meta de patrimônio." },
  { icon: FileText, title: "Relatórios", text: "Exportação em PDF, Excel e CSV com os números da carteira." },
  { icon: ShieldCheck, title: "Segurança", text: "Senhas com bcrypt, sessões com expiração e dados isolados por usuário." },
];

const STACK = [
  { name: "Frontend", desc: "React, TypeScript, Vite, Recharts" },
  { name: "API principal", desc: "Node.js, Express, TypeScript, MongoDB" },
  { name: "API de análises", desc: "Python, FastAPI, NumPy" },
  { name: "Dados de mercado", desc: "Yahoo Finance (cotações e histórico)" },
];

export function SobrePage() {
  return (
    <div>
      <PageHeader title="Sobre o AtlasCapital" subtitle="Conheça a missão e o que a plataforma oferece." />
      <div className={styles.sections}>
        <Reveal>
          <Card className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionIcon} aria-hidden="true"><Target size={18} /></span>
              Nossa missão
            </h2>
            <p className={styles.text}>
              O AtlasCapital nasceu para tornar simples o acompanhamento de uma carteira de ações: cadastrar as
              compras, ver quanto cada posição rende, entender a distribuição do patrimônio e tomar decisões com
              informação — sem planilhas complicadas.
            </p>
          </Card>
        </Reveal>

        <Reveal>
          <Card className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionIcon} aria-hidden="true"><Layers size={18} /></span>
              O que oferecemos
            </h2>
            <div className={styles.featureGrid}>
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div className={styles.feature} key={title}>
                  <Icon size={20} aria-hidden="true" />
                  <span className={styles.featureTitle}>{title}</span>
                  <span className={styles.featureText}>{text}</span>
                </div>
              ))}
            </div>
          </Card>
        </Reveal>

        <Reveal>
          <Card className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionIcon} aria-hidden="true"><Code2 size={18} /></span>
              Tecnologias
            </h2>
            <div className={styles.featureGrid}>
              {STACK.map((item) => (
                <div className={styles.feature} key={item.name}>
                  <span className={styles.featureTitle}>{item.name}</span>
                  <span className={styles.featureText}>{item.desc}</span>
                </div>
              ))}
            </div>
          </Card>
        </Reveal>

        <Reveal>
          <Card className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionIcon} aria-hidden="true"><FolderGit2 size={18} /></span>
              Código aberto
            </h2>
            <p className={styles.text}>
              O AtlasCapital é open-source. Para contribuir, relatar um problema ou sugerir melhorias, visite o repositório.
            </p>
            <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className={styles.externalLink}>
              <FolderGit2 size={16} aria-hidden="true" /> github.com/FelipeFreitasRossi/AtlasCapital
              <span className="visually-hidden"> (abre em nova aba)</span>
            </a>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
