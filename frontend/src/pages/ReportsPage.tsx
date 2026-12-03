// frontend/src/pages/ReportsPage.tsx
// Exportação + pré-visualização exatamente com os mesmos números do arquivo.

import { useMemo } from "react";
import { FileBarChart, Info } from "lucide-react";
import pageStyles from "./Page.module.css";
import styles from "./ReportsPage.module.css";
import { PageHeader } from "../components/PageHeader/PageHeader";
import { ExportButtons } from "../components/ExportButtons/ExportButtons";
import { Reveal } from "../components/Reveal/Reveal";
import { Card, CardHeader, EmptyState, ErrorState, LoadingBlock, cx } from "../components/ui";
import { usePortfolio } from "../context/PortfolioContext";
import { formatCurrency, formatIsoDay, formatNumber, formatPercent } from "../lib/format";

export function ReportsPage() {
  const { stocks, totals, status, error, reload } = usePortfolio();
  const isLoading = status === "loading" || status === "idle";
  const rows = useMemo(
    () => [...stocks].sort((a, b) => a.ticker.localeCompare(b.ticker) || a.purchaseDate.localeCompare(b.purchaseDate)),
    [stocks],
  );

  return (
    <div className={pageStyles.stack}>
      <PageHeader title="Relatórios" subtitle="Baixe o resumo da sua carteira em PDF, Excel ou CSV." />

      {status === "error" && error ? (
        <Card>
          <ErrorState message={error} onRetry={() => void reload()} />
        </Card>
      ) : (
        <>
          <Reveal>
            <Card>
              <CardHeader icon={<FileBarChart size={18} />} title="Exportar" subtitle="Os arquivos são gerados no seu navegador com as últimas cotações carregadas." />
              <ExportButtons stocks={stocks} />
              <p className={cx(pageStyles.note, styles.note)}>
                <Info size={14} aria-hidden="true" />
                O CSV usa ponto e vírgula e vírgula decimal (padrão do Excel em português). No Excel (.xlsx), os valores
                ficam como números, prontos para somar e filtrar.
              </p>
            </Card>
          </Reveal>

          <Reveal delay={0.05}>
            <Card padded={false}>
              <div className={styles.previewHeader}>
                <CardHeader title="Pré-visualização" subtitle="Dados que serão incluídos no arquivo exportado" />
              </div>

              {isLoading ? (
                <div className={styles.padded}><LoadingBlock lines={5} /></div>
              ) : rows.length === 0 ? (
                <EmptyState title="Nenhuma ação cadastrada" description="Cadastre ações para gerar relatórios." />
              ) : (
                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <caption className="visually-hidden">Pré-visualização do relatório da carteira</caption>
                    <thead>
                      <tr>
                        <th scope="col">Ticker</th>
                        <th scope="col">Empresa</th>
                        <th scope="col">Compra</th>
                        <th scope="col" className={styles.numeric}>Qtd.</th>
                        <th scope="col" className={styles.numeric}>Preço compra</th>
                        <th scope="col" className={styles.numeric}>Preço atual</th>
                        <th scope="col" className={styles.numeric}>Investido</th>
                        <th scope="col" className={styles.numeric}>Valor atual</th>
                        <th scope="col" className={styles.numeric}>Resultado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((stock) => (
                        <tr key={stock.id}>
                          <td className={styles.ticker}>{stock.ticker}</td>
                          <td className={styles.name} title={stock.name}>{stock.name}</td>
                          <td>{formatIsoDay(stock.purchaseDate)}</td>
                          <td className={styles.numeric}>{formatNumber(stock.quantity)}</td>
                          <td className={styles.numeric}>{formatCurrency(stock.buyPrice)}</td>
                          <td className={styles.numeric}>{formatCurrency(stock.currentPrice)}</td>
                          <td className={styles.numeric}>{formatCurrency(stock.investedValue)}</td>
                          <td className={styles.numeric}>{formatCurrency(stock.currentValue)}</td>
                          <td className={cx(styles.numeric, stock.profitLoss >= 0 ? "positive" : "negative")}>
                            {formatCurrency(stock.profitLoss)}
                            <span className={styles.percent}>{formatPercent(stock.profitLossPercent)}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <th scope="row" colSpan={6}>Total</th>
                        <td className={styles.numeric}>{formatCurrency(totals.investedValue)}</td>
                        <td className={styles.numeric}>{formatCurrency(totals.currentValue)}</td>
                        <td className={cx(styles.numeric, totals.profitLoss >= 0 ? "positive" : "negative")}>
                          {formatCurrency(totals.profitLoss)}
                          <span className={styles.percent}>{formatPercent(totals.profitLossPercent)}</span>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </Card>
          </Reveal>
        </>
      )}
    </div>
  );
}
