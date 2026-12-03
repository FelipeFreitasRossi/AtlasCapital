// frontend/src/components/StockTable/StockTable.tsx
// Lançamentos da carteira: tabela ordenável no desktop e cartões no celular
// (antes era uma tabela larga espremida na tela pequena).

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronDown, ChevronUp, ChevronsUpDown, Pencil, Trash2 } from "lucide-react";
import type { StockWithMetrics } from "../../types/stock";
import { formatCurrency, formatIsoDay, formatNumber, formatPercent, formatRelativeTime } from "../../lib/format";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { cx, inputClassName } from "../ui";
import styles from "./StockTable.module.css";

interface StockTableProps {
  stocks: StockWithMetrics[];
  onEdit: (stock: StockWithMetrics) => void;
  onDelete: (stock: StockWithMetrics) => void;
}

type SortField = "ticker" | "quantity" | "buyPrice" | "currentPrice" | "purchaseDate" | "currentValue" | "profitLoss" | "profitLossPercent";
type SortDirection = "asc" | "desc";

const COLUMNS: { field: SortField; label: string; numeric?: boolean }[] = [
  { field: "ticker", label: "Ativo" },
  { field: "quantity", label: "Qtd.", numeric: true },
  { field: "buyPrice", label: "Preço compra", numeric: true },
  { field: "currentPrice", label: "Preço atual", numeric: true },
  { field: "purchaseDate", label: "Compra" },
  { field: "currentValue", label: "Valor atual", numeric: true },
  { field: "profitLoss", label: "Resultado", numeric: true },
];

const SORT_OPTIONS: { value: `${SortField}:${SortDirection}`; label: string }[] = [
  { value: "currentValue:desc", label: "Maior valor atual" },
  { value: "profitLoss:desc", label: "Maior lucro" },
  { value: "profitLoss:asc", label: "Maior prejuízo" },
  { value: "profitLossPercent:desc", label: "Maior rentabilidade (%)" },
  { value: "ticker:asc", label: "Ticker (A–Z)" },
  { value: "purchaseDate:desc", label: "Compra mais recente" },
  { value: "purchaseDate:asc", label: "Compra mais antiga" },
];

function DayChange({ stock }: { stock: StockWithMetrics }) {
  if (stock.priceSource === "manual") return <span className={styles.manual} title="Preço informado manualmente">manual</span>;
  if (typeof stock.changePercent !== "number") return null;
  const percent = stock.changePercent * 100;
  return <span className={cx(styles.dayChange, percent > 0 ? "positive" : percent < 0 ? "negative" : undefined)}>{formatPercent(percent)}</span>;
}

function ResultBadge({ stock }: { stock: StockWithMetrics }) {
  const isPositive = stock.profitLoss >= 0;
  return (
    <span className={cx(styles.badge, isPositive ? styles.badgePositive : styles.badgeNegative)}>
      {isPositive ? <ArrowUpRight size={13} aria-hidden="true" /> : <ArrowDownRight size={13} aria-hidden="true" />}
      <span>
        {formatCurrency(stock.profitLoss)}
        <span className={styles.badgePercent}>{formatPercent(stock.profitLossPercent)}</span>
      </span>
    </span>
  );
}

function RowActions({ stock, onEdit, onDelete }: { stock: StockWithMetrics; onEdit: StockTableProps["onEdit"]; onDelete: StockTableProps["onDelete"] }) {
  return (
    <div className={styles.actions}>
      <button type="button" className={styles.actionButton} onClick={() => onEdit(stock)} aria-label={`Editar ${stock.ticker}`} title="Editar">
        <Pencil size={15} />
        <span className={styles.actionText}>Editar</span>
      </button>
      <button
        type="button"
        className={cx(styles.actionButton, styles.deleteButton)}
        onClick={() => onDelete(stock)}
        aria-label={`Apagar ${stock.ticker}`}
        title="Apagar"
      >
        <Trash2 size={15} />
        <span className={styles.actionText}>Apagar</span>
      </button>
    </div>
  );
}

export function StockTable({ stocks, onEdit, onDelete }: StockTableProps) {
  const [sortField, setSortField] = useState<SortField>("currentValue");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const isMobile = useMediaQuery("(max-width: 760px)");

  function handleSort(field: SortField) {
    if (field === sortField) setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    else {
      setSortField(field);
      setSortDirection(field === "ticker" || field === "purchaseDate" ? "asc" : "desc");
    }
  }

  const sortedStocks = useMemo(() => {
    const factor = sortDirection === "asc" ? 1 : -1;
    return [...stocks].sort((a, b) => {
      const valueA = a[sortField];
      const valueB = b[sortField];
      const comparison =
        typeof valueA === "string" && typeof valueB === "string"
          ? valueA.localeCompare(valueB, "pt-BR")
          : (valueA as number) - (valueB as number);
      return comparison * factor || a.ticker.localeCompare(b.ticker);
    });
  }, [stocks, sortField, sortDirection]);

  if (isMobile) {
    return (
      <div>
        <label className={styles.mobileSort}>
          <span className={styles.mobileSortLabel}>Ordenar por</span>
          <select
            className={cx(inputClassName, styles.select)}
            value={`${sortField}:${sortDirection}`}
            onChange={(event) => {
              const [field, direction] = event.target.value.split(":") as [SortField, SortDirection];
              setSortField(field);
              setSortDirection(direction);
            }}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <ul className={styles.cardList}>
          {sortedStocks.map((stock) => (
            <li key={stock.id} className={styles.stockCard}>
              <div className={styles.cardTop}>
                <div className={styles.assetCell}>
                  <span className={styles.ticker}>{stock.ticker}</span>
                  <span className={styles.name}>{stock.name}</span>
                </div>
                <ResultBadge stock={stock} />
              </div>
              <dl className={styles.cardGrid}>
                <div><dt>Quantidade</dt><dd>{formatNumber(stock.quantity)}</dd></div>
                <div><dt>Valor atual</dt><dd>{formatCurrency(stock.currentValue)}</dd></div>
                <div><dt>Preço compra</dt><dd>{formatCurrency(stock.buyPrice)}</dd></div>
                <div><dt>Preço atual</dt><dd>{formatCurrency(stock.currentPrice)} <DayChange stock={stock} /></dd></div>
                <div><dt>Data da compra</dt><dd>{formatIsoDay(stock.purchaseDate)}</dd></div>
                <div><dt>Cotação</dt><dd>{formatRelativeTime(stock.lastUpdated)}</dd></div>
              </dl>
              <RowActions stock={stock} onEdit={onEdit} onDelete={onDelete} />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <caption className="visually-hidden">Ações da carteira — clique nos cabeçalhos para ordenar</caption>
        <thead>
          <tr>
            {COLUMNS.map(({ field, label, numeric }) => {
              const isSorted = sortField === field;
              const SortIcon = !isSorted ? ChevronsUpDown : sortDirection === "asc" ? ChevronUp : ChevronDown;
              return (
                <th
                  key={field}
                  scope="col"
                  className={cx(numeric && styles.numeric)}
                  aria-sort={isSorted ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}
                >
                  <button type="button" className={cx(styles.sortButton, isSorted && styles.sortActive)} onClick={() => handleSort(field)}>
                    {label}
                    <SortIcon size={13} aria-hidden="true" />
                  </button>
                </th>
              );
            })}
            <th scope="col" className={styles.actionsHeader}>
              <span className="visually-hidden">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {sortedStocks.map((stock) => (
            <tr key={stock.id}>
              <td>
                <div className={styles.assetCell}>
                  <span className={styles.ticker}>{stock.ticker}</span>
                  <span className={styles.name} title={stock.name}>{stock.name}</span>
                </div>
              </td>
              <td className={styles.numeric}>{formatNumber(stock.quantity)}</td>
              <td className={styles.numeric}>{formatCurrency(stock.buyPrice)}</td>
              <td className={styles.numeric}>
                <div className={styles.priceCell}>
                  {formatCurrency(stock.currentPrice)}
                  <DayChange stock={stock} />
                </div>
              </td>
              <td>{formatIsoDay(stock.purchaseDate)}</td>
              <td className={styles.numeric}>{formatCurrency(stock.currentValue)}</td>
              <td className={styles.numeric}><ResultBadge stock={stock} /></td>
              <td><RowActions stock={stock} onEdit={onEdit} onDelete={onDelete} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
