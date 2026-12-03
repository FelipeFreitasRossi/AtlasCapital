// frontend/src/context/PortfolioContext.tsx
//
// Estado da carteira do usuário logado. Corrige três problemas do antigo
// useStocks (chamado no App, fora da área autenticada):
// 1) a carteira era buscada uma única vez, ao abrir o app — depois do login
//    a lista ficava vazia até recarregar a página;
// 2) ao sair e entrar com outra conta, a carteira da conta anterior
//    continuava na memória;
// 3) os preços nunca eram recarregados enquanto o app ficava aberto.
//
// Também concentra o formulário de ação e a confirmação de exclusão, para
// qualquer página poder abri-los.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { stockService } from "../services/stockService";
import { checkAlerts } from "../services/aiService";
import { aggregatePositions, computeTotals, enrichStock, latestPriceUpdate } from "../lib/portfolio";
import type { PortfolioTotals, Position } from "../lib/portfolio";
import { ApiError, getErrorMessage } from "../lib/http";
import { pushToast } from "../components/Toast/toastStore";
import { StockForm } from "../components/StockForm/StockForm";
import { ConfirmDialog } from "../components/ui";
import type { Stock, StockInput, StockWithMetrics, RefreshResult } from "../types/stock";

type LoadStatus = "idle" | "loading" | "ready" | "error";

interface PortfolioContextValue {
  stocks: StockWithMetrics[];
  positions: Position[];
  totals: PortfolioTotals;
  status: LoadStatus;
  isLoading: boolean;
  error: string | null;
  lastPriceUpdate: string | null;
  reload: () => Promise<void>;
  saveStock: (data: StockInput, id?: string) => Promise<StockWithMetrics>;
  removeStock: (id: string) => Promise<void>;
  refreshPrices: () => Promise<RefreshResult>;
  openCreateForm: () => void;
  openEditForm: (stock: StockWithMetrics) => void;
  requestDelete: (stock: StockWithMetrics) => void;
}

const PortfolioContext = createContext<PortfolioContextValue | undefined>(undefined);

const BACKGROUND_REFRESH_MS = 5 * 60_000;
const ALERT_CHECK_MS = 60_000;

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [rawStocks, setRawStocks] = useState<Stock[]>([]);
  const [status, setStatus] = useState<LoadStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  // Formulário / exclusão
  const [editing, setEditing] = useState<StockWithMetrics | null | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<StockWithMetrics | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(async ({ silent = false }: { silent?: boolean } = {}) => {
    const requestId = ++requestIdRef.current;
    if (!silent) {
      setStatus("loading");
      setError(null);
    }
    try {
      const data = await stockService.getAll();
      if (requestId !== requestIdRef.current) return; // resposta antiga: descarta
      setRawStocks(data);
      setStatus("ready");
      setError(null);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      if (err instanceof ApiError && err.status === 401) return; // AuthContext encerra a sessão
      if (silent) return; // falha em atualização de fundo não derruba a tela
      setError(getErrorMessage(err, "Não foi possível carregar sua carteira."));
      setStatus("error");
    }
  }, []);

  // Troca de usuário: limpa tudo e carrega a carteira do novo usuário
  useEffect(() => {
    requestIdRef.current += 1;
    setRawStocks([]);
    setEditing(undefined);
    setPendingDelete(null);
    if (!userId) {
      setStatus("idle");
      setError(null);
      return;
    }
    void load();
  }, [userId, load]);

  // Atualização silenciosa periódica (só com a aba visível)
  useEffect(() => {
    if (!userId) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load({ silent: true });
    }, BACKGROUND_REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load({ silent: true });
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId, load]);

  const stocks = useMemo(() => rawStocks.map(enrichStock), [rawStocks]);
  const totals = useMemo(() => computeTotals(stocks), [stocks]);
  const positions = useMemo(() => aggregatePositions(stocks), [stocks]);
  const lastPriceUpdate = useMemo(() => latestPriceUpdate(rawStocks), [rawStocks]);

  // Verificação de alertas com as cotações carregadas
  const stocksRef = useRef(stocks);
  const totalRef = useRef(totals.currentValue);
  stocksRef.current = stocks;
  totalRef.current = totals.currentValue;

  useEffect(() => {
    if (!userId || status !== "ready") return;
    let stopped = false;

    async function runCheck() {
      if (stopped || document.visibilityState !== "visible" || stocksRef.current.length === 0) return;
      try {
        const result = await checkAlerts(stocksRef.current, totalRef.current);
        result.newlyTriggered.forEach((alert) =>
          pushToast(alert.message ?? "Um alerta foi disparado.", "warning", "Alerta disparado"),
        );
      } catch (err) {
        // Serviço de alertas indisponível/mal configurado: para de insistir nesta sessão.
        if (err instanceof ApiError && (err.status === 401 || err.status === 503)) stopped = true;
      }
    }

    const first = window.setTimeout(runCheck, 4000);
    const timer = window.setInterval(runCheck, ALERT_CHECK_MS);
    return () => {
      stopped = true;
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [userId, status]);

  const saveStock = useCallback(async (data: StockInput, id?: string) => {
    const saved = id ? await stockService.update(id, data) : await stockService.create(data);
    setRawStocks((prev) => (id ? prev.map((s) => (s.id === id ? saved : s)) : [saved, ...prev]));
    return enrichStock(saved);
  }, []);

  const removeStock = useCallback(async (id: string) => {
    await stockService.delete(id);
    setRawStocks((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const refreshPrices = useCallback(async () => {
    const result = await stockService.refreshPrices();
    await load({ silent: true });
    return result;
  }, [load]);

  const openCreateForm = useCallback(() => setEditing(null), []);
  const openEditForm = useCallback((stock: StockWithMetrics) => setEditing(stock), []);
  const requestDelete = useCallback((stock: StockWithMetrics) => setPendingDelete(stock), []);

  async function handleFormSubmit(data: StockInput) {
    const isEditing = Boolean(editing?.id);
    const saved = await saveStock(data, editing?.id);
    setEditing(undefined);
    pushToast(
      saved.priceSource === "manual"
        ? `${saved.ticker} salva. Cotação online indisponível: usamos o preço informado.`
        : isEditing
          ? `${saved.ticker} atualizada com sucesso.`
          : `${saved.ticker} adicionada à carteira.`,
      saved.priceSource === "manual" ? "info" : "success",
    );
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await removeStock(pendingDelete.id);
      pushToast(`${pendingDelete.ticker} removida da carteira.`, "info");
      setPendingDelete(null);
    } catch (err) {
      pushToast(getErrorMessage(err, "Não foi possível apagar a ação."), "error");
    } finally {
      setIsDeleting(false);
    }
  }

  const value = useMemo<PortfolioContextValue>(
    () => ({
      stocks,
      positions,
      totals,
      status,
      isLoading: status === "loading" || status === "idle",
      error,
      lastPriceUpdate,
      reload: () => load(),
      saveStock,
      removeStock,
      refreshPrices,
      openCreateForm,
      openEditForm,
      requestDelete,
    }),
    [stocks, positions, totals, status, error, lastPriceUpdate, load, saveStock, removeStock, refreshPrices, openCreateForm, openEditForm, requestDelete],
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
      {editing !== undefined && (
        <StockForm initialData={editing} onCancel={() => setEditing(undefined)} onSubmit={handleFormSubmit} />
      )}
      <ConfirmDialog
        isOpen={pendingDelete !== null}
        title={`Apagar ${pendingDelete?.ticker ?? ""}?`}
        description={
          pendingDelete ? (
            <>
              O lançamento de <strong>{pendingDelete.quantity.toLocaleString("pt-BR")}</strong> ações de{" "}
              <strong>{pendingDelete.name}</strong> será removido da carteira. Essa ação não pode ser desfeita.
            </>
          ) : null
        }
        confirmLabel="Apagar"
        isConfirming={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </PortfolioContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePortfolio(): PortfolioContextValue {
  const context = useContext(PortfolioContext);
  if (!context) throw new Error("usePortfolio deve ser usado dentro de um PortfolioProvider");
  return context;
}
