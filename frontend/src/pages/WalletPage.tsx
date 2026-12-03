// frontend/src/pages/WalletPage.tsx

import { useMemo, useState } from "react";
import { Plus, Search, Wallet, X } from "lucide-react";
import pageStyles from "./Page.module.css";
import styles from "./WalletPage.module.css";
import { PageHeader } from "../components/PageHeader/PageHeader";
import { StockTable } from "../components/StockTable/StockTable";
import { DateField } from "../components/DateField/DateField";
import { Reveal } from "../components/Reveal/Reveal";
import { Button, Card, EmptyState, ErrorState, Field, LoadingBlock, inputClassName } from "../components/ui";
import { usePortfolio } from "../context/PortfolioContext";
import { computeTotals } from "../lib/portfolio";
import { formatCurrency, formatPercent, todayIso } from "../lib/format";

function normalize(text: string) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function WalletPage() {
  const { stocks, status, error, reload, openCreateForm, openEditForm, requestDelete } = usePortfolio();
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const isLoading = status === "loading" || status === "idle";

  const rangeError = dateFrom && dateTo && dateFrom > dateTo ? "A data inicial é posterior à data final." : undefined;

  const filteredStocks = useMemo(() => {
    const term = normalize(searchTerm.trim());
    return stocks.filter((stock) => {
      const matchesSearch = !term || normalize(`${stock.ticker} ${stock.name}`).includes(term);
      const matchesFrom = !dateFrom || stock.purchaseDate >= dateFrom;
      const matchesTo = !dateTo || stock.purchaseDate <= dateTo;
      return matchesSearch && matchesFrom && matchesTo;
    });
  }, [stocks, searchTerm, dateFrom, dateTo]);

  const filteredTotals = useMemo(() => computeTotals(filteredStocks), [filteredStocks]);
  const hasActiveFilters = searchTerm !== "" || dateFrom !== "" || dateTo !== "";

  function clearFilters() {
    setSearchTerm("");
    setDateFrom("");
    setDateTo("");
  }

  return (
    <div className={pageStyles.stack}>
      <PageHeader
        title="Minha carteira"
        subtitle="Todos os lançamentos, com filtros, ordenação e edição."
        actions={
          <Button variant="primary" icon={<Plus size={18} />} onClick={openCreateForm}>
            Nova ação
          </Button>
        }
      />

      {status === "error" && error ? (
        <Card>
          <ErrorState message={error} onRetry={() => void reload()} />
        </Card>
      ) : (
        <>
          <Reveal>
            <Card className={styles.filters} as="div">
              <div className={styles.searchField}>
                <label className={styles.searchLabel} htmlFor="wallet-search">Ticker ou empresa</label>
                <div className={styles.searchWrapper}>
                  <Search size={16} className={styles.searchIcon} aria-hidden="true" />
                  <input
                    id="wallet-search"
                    type="search"
                    className={`${inputClassName} ${styles.searchInput}`}
                    placeholder="Ex.: PETR4 ou Petrobras"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    autoComplete="off"
                  />
                </div>
              </div>
              <Field id="wallet-date-from" label="Comprado a partir de" error={rangeError}>
                <DateField id="wallet-date-from" value={dateFrom} onChange={setDateFrom} placeholder="Data inicial" max={todayIso()} modalTitle="Comprado a partir de" />
              </Field>
              <Field id="wallet-date-to" label="Comprado até">
                <DateField id="wallet-date-to" value={dateTo} onChange={setDateTo} placeholder="Data final" max={todayIso()} modalTitle="Comprado até" />
              </Field>
              {hasActiveFilters && (
                <Button variant="ghost" icon={<X size={16} />} onClick={clearFilters} className={styles.clearButton}>
                  Limpar filtros
                </Button>
              )}
            </Card>
          </Reveal>

          <Reveal delay={0.05}>
            <Card>
              <div className={styles.tableHeader}>
                <div>
                  <h2 className={styles.tableTitle}>Lançamentos</h2>
                  {!isLoading && (
                    <p className={styles.tableSubtitle} aria-live="polite">
                      {hasActiveFilters
                        ? `${filteredStocks.length} de ${stocks.length} lançamentos`
                        : `${stocks.length} ${stocks.length === 1 ? "lançamento" : "lançamentos"}`}
                    </p>
                  )}
                </div>
                {!isLoading && filteredStocks.length > 0 && (
                  <dl className={styles.summary}>
                    <div>
                      <dt>Valor atual</dt>
                      <dd>{formatCurrency(filteredTotals.currentValue)}</dd>
                    </div>
                    <div>
                      <dt>Resultado</dt>
                      <dd className={filteredTotals.profitLoss >= 0 ? "positive" : "negative"}>
                        {formatCurrency(filteredTotals.profitLoss)} ({formatPercent(filteredTotals.profitLossPercent)})
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              {isLoading ? (
                <LoadingBlock label="Carregando sua carteira..." lines={5} />
              ) : stocks.length === 0 ? (
                <EmptyState
                  icon={<Wallet size={22} />}
                  title="Sua carteira está vazia"
                  description="Adicione sua primeira ação para começar a acompanhar o desempenho."
                  action={
                    <Button variant="primary" icon={<Plus size={16} />} onClick={openCreateForm}>
                      Nova ação
                    </Button>
                  }
                />
              ) : filteredStocks.length === 0 ? (
                <EmptyState
                  icon={<Search size={22} />}
                  title="Nenhum lançamento encontrado"
                  description="Nenhuma ação corresponde aos filtros aplicados."
                  action={<Button onClick={clearFilters}>Limpar filtros</Button>}
                />
              ) : (
                <StockTable stocks={filteredStocks} onEdit={openEditForm} onDelete={requestDelete} />
              )}
            </Card>
          </Reveal>
        </>
      )}
    </div>
  );
}
