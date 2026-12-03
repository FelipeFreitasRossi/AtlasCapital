// frontend/src/pages/AlertsPage.tsx
// Alertas do usuário (agora privados: cada conta vê só os seus).

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Bell, BellRing, PieChart, RefreshCw, RotateCcw, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import pageStyles from "./Page.module.css";
import styles from "./AlertsPage.module.css";
import { PageHeader } from "../components/PageHeader/PageHeader";
import { Reveal } from "../components/Reveal/Reveal";
import { Button, Card, CardHeader, ConfirmDialog, EmptyState, ErrorState, Field, InlineAlert, LoadingBlock, SelectModal, cx, inputClassName } from "../components/ui";
import { pushToast } from "../components/Toast/toastStore";
import { usePortfolio } from "../context/PortfolioContext";
import { checkAlerts, createAlert, deleteAlert, listAlerts, resetAlert } from "../services/aiService";
import { getErrorMessage } from "../lib/http";
import { formatCurrency, formatDateTime, formatNumber, parseDecimal } from "../lib/format";
import type { AlertOut, AlertType } from "../types/aiFeatures";

const TYPE_OPTIONS: { value: AlertType; label: string; description: string; icon: ReactNode }[] = [
  { value: "price_drop_percent", label: "Queda percentual", description: "Quando o ativo cair X% abaixo do preço médio de compra", icon: <TrendingDown size={16} /> },
  { value: "price_target_above", label: "Preço acima de", description: "Quando a cotação ultrapassar um valor", icon: <TrendingUp size={16} /> },
  { value: "price_target_below", label: "Preço abaixo de", description: "Quando a cotação cair abaixo de um valor", icon: <TrendingDown size={16} /> },
  { value: "portfolio_value_above", label: "Patrimônio total", description: "Quando o patrimônio ultrapassar um valor", icon: <PieChart size={16} /> },
];

function describeAlert(alert: AlertOut): string {
  switch (alert.type) {
    case "price_drop_percent":
      return `${alert.ticker} cair ${formatNumber(alert.thresholdPercent ?? 0)}% abaixo do preço médio`;
    case "price_target_above":
      return `${alert.ticker} passar de ${formatCurrency(alert.thresholdPrice ?? 0)}`;
    case "price_target_below":
      return `${alert.ticker} ficar abaixo de ${formatCurrency(alert.thresholdPrice ?? 0)}`;
    case "portfolio_value_above":
      return `Patrimônio ultrapassar ${formatCurrency(alert.thresholdValue ?? 0)}`;
    default:
      return "Alerta";
  }
}

export function AlertsPage() {
  const { stocks, positions, totals } = usePortfolio();
  const [alerts, setAlerts] = useState<AlertOut[]>([]);
  const [listStatus, setListStatus] = useState<"loading" | "ready" | "error">("loading");
  const [listError, setListError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const [type, setType] = useState<AlertType>("price_drop_percent");
  const [ticker, setTicker] = useState("");
  const [threshold, setThreshold] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<AlertOut | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const needsTicker = type !== "portfolio_value_above";
  const position = positions.find((p) => p.ticker === ticker);

  const assetOptions = useMemo(
    () =>
      [...positions]
        .sort((a, b) => a.ticker.localeCompare(b.ticker))
        .map((p) => ({ value: p.ticker, label: p.ticker, description: p.name, meta: formatCurrency(p.currentPrice) })),
    [positions],
  );

  const loadAlerts = useCallback(async (signal?: AbortSignal) => {
    setListStatus("loading");
    setListError(null);
    try {
      const data = await listAlerts(signal);
      setAlerts(data);
      setListStatus("ready");
    } catch (err) {
      if (signal?.aborted) return;
      setListError(getErrorMessage(err, "Não foi possível carregar os alertas."));
      setListStatus("error");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadAlerts(controller.signal);
    return () => controller.abort();
  }, [loadAlerts]);

  useEffect(() => {
    if (!ticker && assetOptions.length > 0) setTicker(assetOptions[0].value);
  }, [assetOptions, ticker]);

  function thresholdLabel() {
    if (type === "price_drop_percent") return "Queda de (%)";
    if (type === "portfolio_value_above") return "Patrimônio alvo (R$)";
    return "Preço alvo (R$)";
  }

  function thresholdHint() {
    if (type === "portfolio_value_above") return `Patrimônio atual: ${formatCurrency(totals.currentValue)}`;
    if (position && type !== "price_drop_percent") return `Cotação atual de ${position.ticker}: ${formatCurrency(position.currentPrice)}`;
    if (position) return `Preço médio de ${position.ticker}: ${formatCurrency(position.averagePrice)}`;
    return undefined;
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    const value = parseDecimal(threshold);
    const errors: Record<string, string> = {};
    if (needsTicker && !ticker) errors.ticker = "Selecione um ativo.";
    if (!Number.isFinite(value) || value <= 0) errors.threshold = "Informe um valor maior que zero.";
    else if (type === "price_drop_percent" && value > 100) errors.threshold = "A queda deve ser de até 100%.";
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const created = await createAlert({
        type,
        ticker: needsTicker ? ticker : undefined,
        thresholdPercent: type === "price_drop_percent" ? value : undefined,
        thresholdPrice: type === "price_target_above" || type === "price_target_below" ? value : undefined,
        thresholdValue: type === "portfolio_value_above" ? value : undefined,
      });
      setAlerts((prev) => [created, ...prev]);
      setThreshold("");
      pushToast("Alerta criado. Vamos avisar enquanto o app estiver aberto.", "success");
    } catch (err) {
      setFormError(getErrorMessage(err, "Não foi possível criar o alerta."));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCheckNow() {
    setIsChecking(true);
    try {
      const response = await checkAlerts(stocks, totals.currentValue);
      setAlerts(response.allAlerts);
      if (response.newlyTriggered.length === 0) pushToast("Nenhum alerta novo disparado agora.", "info");
      else response.newlyTriggered.forEach((alert) => pushToast(alert.message ?? "Um alerta foi disparado.", "warning", "Alerta disparado"));
    } catch (err) {
      pushToast(getErrorMessage(err, "Não foi possível verificar os alertas."), "error");
    } finally {
      setIsChecking(false);
    }
  }

  async function handleReset(alert: AlertOut) {
    setBusyId(alert.id);
    try {
      const updated = await resetAlert(alert.id);
      setAlerts((prev) => prev.map((item) => (item.id === alert.id ? updated : item)));
      pushToast("Alerta reativado.", "success");
    } catch (err) {
      pushToast(getErrorMessage(err, "Não foi possível reativar o alerta."), "error");
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await deleteAlert(pendingDelete.id);
      setAlerts((prev) => prev.filter((alert) => alert.id !== pendingDelete.id));
      pushToast("Alerta removido.", "info");
      setPendingDelete(null);
    } catch (err) {
      pushToast(getErrorMessage(err, "Não foi possível apagar o alerta."), "error");
    } finally {
      setIsDeleting(false);
    }
  }

  const active = alerts.filter((alert) => !alert.triggered);
  const triggered = alerts.filter((alert) => alert.triggered);

  function renderAlert(alert: AlertOut) {
    return (
      <li key={alert.id} className={cx(styles.alertItem, alert.triggered && styles.alertTriggered)}>
        <span className={cx(styles.alertIcon, alert.triggered && styles.alertIconTriggered)} aria-hidden="true">
          {alert.triggered ? <BellRing size={17} /> : <Bell size={17} />}
        </span>
        <div className={styles.alertBody}>
          <p className={styles.alertTitle}>Avisar quando {describeAlert(alert)}</p>
          <p className={styles.alertMeta}>
            {alert.triggered ? `Disparado em ${formatDateTime(alert.triggeredAt)}` : `Criado em ${formatDateTime(alert.createdAt)}`}
          </p>
          {alert.triggered && alert.message && <p className={styles.alertMessage}>{alert.message}</p>}
        </div>
        <div className={styles.alertActions}>
          {alert.triggered && (
            <button
              type="button"
              className={styles.iconButton}
              onClick={() => handleReset(alert)}
              disabled={busyId === alert.id}
              aria-label={`Reativar alerta: ${describeAlert(alert)}`}
              title="Reativar"
            >
              <RotateCcw size={16} />
            </button>
          )}
          <button
            type="button"
            className={cx(styles.iconButton, styles.deleteButton)}
            onClick={() => setPendingDelete(alert)}
            aria-label={`Apagar alerta: ${describeAlert(alert)}`}
            title="Apagar"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </li>
    );
  }

  return (
    <div className={pageStyles.stack}>
      <PageHeader title="Alertas" subtitle="Seja avisado sobre movimentos importantes enquanto o AtlasCapital estiver aberto." />

      <div className={pageStyles.twoColumns}>
        <Reveal>
          <Card>
            <CardHeader icon={<Bell size={18} />} title="Novo alerta" />
            <form className={styles.form} onSubmit={handleCreate} noValidate>
              <Field id="alert-type" label="Tipo de alerta">
                <SelectModal
                  id="alert-type"
                  value={type}
                  options={TYPE_OPTIONS}
                  onChange={(value) => {
                    setType(value as AlertType);
                    setThreshold("");
                    setFieldErrors({});
                  }}
                  modalTitle="Tipo de alerta"
                  searchable={false}
                />
              </Field>

              {needsTicker && (
                <Field id="alert-asset" label="Ativo" error={fieldErrors.ticker}>
                  <SelectModal
                    id="alert-asset"
                    value={ticker}
                    options={assetOptions}
                    onChange={setTicker}
                    placeholder={assetOptions.length === 0 ? "Cadastre ações primeiro" : "Selecione um ativo"}
                    modalTitle="Escolha o ativo"
                    emptyMessage="Nenhum ativo na carteira."
                    disabled={assetOptions.length === 0}
                  />
                </Field>
              )}

              <Field label={thresholdLabel()} error={fieldErrors.threshold} hint={thresholdHint()}>
                <input
                  className={inputClassName}
                  inputMode="decimal"
                  value={threshold}
                  onChange={(event) => setThreshold(event.target.value)}
                  placeholder={type === "price_drop_percent" ? "10" : "50,00"}
                  autoComplete="off"
                />
              </Field>

              {formError && <InlineAlert>{formError}</InlineAlert>}

              <Button type="submit" variant="primary" fullWidth isLoading={isSubmitting} loadingText="Criando..." disabled={needsTicker && assetOptions.length === 0}>
                Criar alerta
              </Button>
              <p className={styles.formHint}>
                Os alertas são verificados a cada minuto, com as cotações mais recentes, enquanto o app estiver aberto.
              </p>
            </form>
          </Card>
        </Reveal>

        <Reveal delay={0.06}>
          <Card>
            <CardHeader
              title="Meus alertas"
              subtitle={listStatus === "ready" ? `${active.length} ativo(s) · ${triggered.length} disparado(s)` : undefined}
              actions={
                <Button size="sm" icon={<RefreshCw size={14} />} onClick={handleCheckNow} isLoading={isChecking} loadingText="Verificando..." disabled={listStatus !== "ready" || alerts.length === 0}>
                  Verificar agora
                </Button>
              }
            />

            {listStatus === "loading" ? (
              <LoadingBlock label="Carregando alertas..." lines={4} />
            ) : listStatus === "error" && listError ? (
              <ErrorState compact message={listError} onRetry={() => void loadAlerts()} />
            ) : alerts.length === 0 ? (
              <EmptyState compact icon={<Bell size={22} />} title="Nenhum alerta ainda" description="Crie seu primeiro alerta no formulário ao lado." />
            ) : (
              <div className={styles.lists}>
                {active.length > 0 && (
                  <section aria-label="Alertas ativos">
                    <h3 className={styles.listTitle}>Ativos</h3>
                    <ul className={styles.alertList}>{active.map(renderAlert)}</ul>
                  </section>
                )}
                {triggered.length > 0 && (
                  <section aria-label="Alertas disparados">
                    <h3 className={styles.listTitle}>Disparados</h3>
                    <ul className={styles.alertList}>{triggered.map(renderAlert)}</ul>
                  </section>
                )}
              </div>
            )}
          </Card>
        </Reveal>
      </div>

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        title="Apagar alerta?"
        description={pendingDelete ? `“Avisar quando ${describeAlert(pendingDelete)}” será removido.` : ""}
        confirmLabel="Apagar"
        isConfirming={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
