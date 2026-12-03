// frontend/src/components/Footer/Footer.tsx

import { BookOpen, FolderGit2, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { BrandLogo } from "../Brand/BrandLogo";
import { REPOSITORY_URL } from "../../services/apiConfig";
import styles from "./Footer.module.css";

const TECHNOLOGIES = ["React", "TypeScript", "Vite", "Node.js", "MongoDB", "Python (FastAPI)"];

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brandColumn}>
          <BrandLogo size={34} />
          <p className={styles.tagline}>Gestão simples e visual da sua carteira de ações, do cadastro ao relatório.</p>
        </div>

        <nav className={styles.linksColumn} aria-label="Links do rodapé">
          <span className={styles.columnTitle}>Links úteis</span>
          <Link className={styles.link} to="/sobre">
            <Info size={14} aria-hidden="true" /> Sobre
          </Link>
          <Link className={styles.link} to="/documentacao">
            <BookOpen size={14} aria-hidden="true" /> Documentação
          </Link>
          <a className={styles.link} href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer">
            <FolderGit2 size={14} aria-hidden="true" /> GitHub
            <span className="visually-hidden"> (abre em nova aba)</span>
          </a>
        </nav>

        <div className={styles.techColumn}>
          <span className={styles.columnTitle}>Construído com</span>
          <ul className={styles.techList}>
            {TECHNOLOGIES.map((tech) => (
              <li className={styles.techBadge} key={tech}>{tech}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <span>© {new Date().getFullYear()} AtlasCapital. Todos os direitos reservados.</span>
        <span>Informações para fins de acompanhamento — não constituem recomendação de investimento.</span>
      </div>
    </footer>
  );
}
