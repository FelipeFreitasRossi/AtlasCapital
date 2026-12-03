// frontend/src/pages/Documentacao/DocumentacaoPage.tsx
// Guia de uso — atualizado para refletir o funcionamento atual.

import type { ReactNode } from "react";
import { AlertTriangle, Bell, BookOpen, FileText, LayoutDashboard, PlusCircle, TrendingUp, Wallet, Wand2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PageHeader } from "../../components/PageHeader/PageHeader";
import { Reveal } from "../../components/Reveal/Reveal";
import { Card } from "../../components/ui";
import styles from "../ContentPage.module.css";

interface Section {
  id: string;
  title: string;
  icon: LucideIcon;
  body: ReactNode;
}

const SECTIONS: Section[] = [
  {
    id: "primeiros-passos",
    title: "Primeiros passos",
    icon: BookOpen,
    body: (
      <p className={styles.text}>
        Crie uma conta com nome, e-mail e uma senha de pelo menos 8 caracteres (letras e números). Depois do
        cadastro você verá uma apresentação rápida e chegará ao <strong>Dashboard</strong>. A sessão é mantida por
        até 7 dias e é renovada automaticamente quando você abre o app perto do vencimento.
      </p>
    ),
  },
  {
    id: "cadastrar-acao",
    title: "Cadastrar uma ação",
    icon: PlusCircle,
    body: (
      <>
        <p className={styles.text}>
          Clique em <strong>Nova ação</strong> (no menu lateral, no topo da tela no celular ou na página Minha carteira).
        </p>
        <ul className={styles.list}>
          <li><strong>Ticker:</strong> código do ativo (ex.: PETR4, VALE3, BOVA11). Use <strong>Buscar cotação</strong> para conferir o ativo e preencher o nome.</li>
          <li><strong>Quantidade</strong> e <strong>preço de compra</strong>: aceitam vírgula decimal (ex.: 35,50).</li>
          <li><strong>Data da compra:</strong> não pode estar no futuro.</li>
          <li><strong>Preço atual:</strong> opcional — só é usado se a cotação online estiver indisponível.</li>
        </ul>
      </>
    ),
  },
  {
    id: "dashboard",
    title: "Dashboard",
    icon: LayoutDashboard,
    body: (
      <ul className={styles.list}>
        <li><strong>Indicadores:</strong> patrimônio atual, valor investido, resultado (R$ e %) e variação do dia.</li>
        <li><strong>Resultado por ativo:</strong> lucro ou prejuízo de cada posição, em R$ ou %. Compras do mesmo ticker são somadas.</li>
        <li><strong>Alocação:</strong> participação de cada ativo no patrimônio.</li>
        <li><strong>Diversificação:</strong> peso de cada setor e risco de concentração. Ativos fora da nossa base aparecem como “Não classificado”.</li>
        <li><strong>Atualizar cotações:</strong> busca os preços mais recentes. O servidor também atualiza automaticamente a cada 30 minutos.</li>
      </ul>
    ),
  },
  {
    id: "carteira",
    title: "Minha carteira",
    icon: Wallet,
    body: (
      <ul className={styles.list}>
        <li><strong>Filtrar</strong> por ticker, empresa ou período de compra.</li>
        <li><strong>Ordenar</strong> clicando nos cabeçalhos da tabela (no celular, pelo seletor “Ordenar por”).</li>
        <li><strong>Editar</strong> (ícone de lápis) ou <strong>apagar</strong> (ícone de lixeira, com confirmação) cada lançamento.</li>
      </ul>
    ),
  },
  {
    id: "relatorios",
    title: "Relatórios",
    icon: FileText,
    body: (
      <ul className={styles.list}>
        <li><strong>PDF:</strong> resumo e tabela completa, com totais.</li>
        <li><strong>Excel (.xlsx):</strong> valores numéricos formatados, prontos para cálculos.</li>
        <li><strong>CSV:</strong> separado por ponto e vírgula, compatível com o Excel em português.</li>
      </ul>
    ),
  },
  {
    id: "previsao",
    title: "Previsão",
    icon: TrendingUp,
    body: (
      <>
        <p className={styles.text}>
          Escolha um ativo e o horizonte (7, 30 ou 90 dias). O AtlasCapital busca os fechamentos diários reais dos
          últimos meses e ajusta uma regressão linear sobre os 60 pregões mais recentes. A faixa dourada é o
          intervalo de predição (~95%); o R² indica quanto a tendência explica o movimento recente.
        </p>
        <p className={styles.callout}>
          <AlertTriangle size={16} aria-hidden="true" />
          A projeção apenas estende a tendência recente. Ela não considera notícias, resultados ou eventos e não é recomendação de investimento.
        </p>
      </>
    ),
  },
  {
    id: "simulacao",
    title: "Simulação",
    icon: Wand2,
    body: (
      <p className={styles.text}>
        Escolha <strong>Comprar</strong> ou <strong>Vender</strong>, o ativo (ou um novo ativo, na compra), a quantidade e o
        preço. O resultado compara patrimônio, resultado, rentabilidade e concentração por setor antes e depois.
        Nada é gravado na carteira.
      </p>
    ),
  },
  {
    id: "alertas",
    title: "Alertas",
    icon: Bell,
    body: (
      <>
        <ul className={styles.list}>
          <li><strong>Queda percentual:</strong> quando o ativo cai X% abaixo do preço médio de compra.</li>
          <li><strong>Preço acima de / abaixo de:</strong> quando a cotação cruza o valor definido.</li>
          <li><strong>Patrimônio total:</strong> quando a carteira ultrapassa um valor.</li>
        </ul>
        <p className={styles.text}>
          Os alertas são verificados a cada minuto enquanto o AtlasCapital está aberto, usando as cotações mais
          recentes. Um alerta disparado pode ser reativado ou apagado. Cada conta vê apenas os próprios alertas.
        </p>
      </>
    ),
  },
];

export function DocumentacaoPage() {
  return (
    <div>
      <PageHeader title="Documentação" subtitle="Guia rápido para aproveitar todos os recursos do AtlasCapital." />
      <div className={styles.layout}>
        <nav className={styles.toc} aria-label="Índice da documentação">
          <p className={styles.tocTitle}>Nesta página</p>
          <ol className={styles.tocList}>
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a className={styles.tocLink} href={`#${section.id}`}>
                  <section.icon size={15} aria-hidden="true" /> {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className={styles.sections}>
          {SECTIONS.map(({ id, title, icon: Icon, body }) => (
            <Reveal key={id}>
              <Card className={styles.section} id={id}>
                <h2 className={styles.sectionTitle}>
                  <span className={styles.sectionIcon} aria-hidden="true"><Icon size={18} /></span>
                  {title}
                </h2>
                {body}
              </Card>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  );
}
