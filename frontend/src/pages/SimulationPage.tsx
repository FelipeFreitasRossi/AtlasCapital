// frontend/src/pages/SimulationPage.tsx
//
// Simulação "E se". Correções principais:
// - o preço era um slider limitado a ±50% do preço atual (para um ativo novo,
//   R$ 25 a R$ 75!) — agora é um campo livre, com atalho para a cotação real;
// - os campos eram zerados a cada atualização da carteira;
// - a venda considerava só o primeiro lançamento do ticker (backend corrigido).

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AlertTriangle, ArrowRight, Search, Sparkles, Wand2 } from "lucide-react";
import pageStyles from "./Page.module.css";
import styles from "./SimulationPage.module.css";
import { PageHeader } from "../components/PageHeader/PageHeader";
import { Reveal } from "../components/Reveal/Reveal";
import { Button, Card, CardHeader, EmptyState, Field, InlineAlert, SegmentedControl, SelectModal, cx, inputClassName } from "../components/ui";
import { usePortfolio } from "../context/PortfolioContext";
import { simulateOperation } from "../services/aiService";
import { marketService } from "../services/stockService";
import { getErrorMessage } from "../lib/http";
import { formatCurrency, formatNumber, formatPercent, formatSignedCurrency, parseDecimal } from "../lib/format";
import type { PortfolioMetrics, SimulationResponse } from "../types/aiFeatures";

const NEW_ASSET = "__novo__";
type Action = "buy" | "sell";

function toText(value: number) {
  return Number.isFinite(value) ? String(Math.round(value * 100) / 100).replace(".", ",") : "";
}

const RISK_LABEL: Record<PortfolioMetrics["concentrationRisk"], string> = { baixo: "Baixo", médio: "Médio", alto: "Alto" };

function MetricRow({ label, before, after, format, highlight = false }: { label: string; before: number; after: number; format: (v: number) => string; highlight?: boolean }) {
  const delta = after - before;
  return (
    <div className={cx(styles.metricRow, highlight && styles.metricHighlight)}>
      <span className={styles.metricLabel}>{label}</span>
      <span className={styles.metricBefore}>{format(before)}</span>
      <ArrowRight size={14} className={styles.metricArrow} aria-hidden="true" />
      <span className={styles.metricAfter}>
        {format(after)}
        {Math.abs(delta) > 0.004 && (
          <span className={cx(styles.metricDelta, delta > 0 ? "positive" : "negative")}>{delta > 0 ? "▲" : "▼"}</span>
        )}
      </span>
    </div>
  );
}

function SectorComparison({ before, after }: { before: PortfolioMetrics; after: PortfolioMetrics }) {
  const sectors = useMemo(() => {
    const names = new Set([...before.sectorBreakdown, ...after.sectorBreakdown].map((s) => s.sector));
    return [...names]
      .map((sector) => ({
        sector,
        before: before.sectorBreakdown.find((s) => s.sector === sector)?.percent ?? 0,
        after: after.sectorBreakdown.find((s) => s.sector === sector)?.percent ?? 0,
      }))
      .sort((a, b) => b.after - a.after)
      .slice(0, 6);
  }, [before, after]);

  if (sectors.length === 0) return null;
  return (
    <div className={styles.sectors}>
      <h3 className={styles.sectorsTitle}>Peso por setor (antes → depois)</h3>
      <ul className={styles.sectorList}>
        {sectors.map((item) => (
          <li key={item.sector} className={styles.sectorRow}>
            <div className={styles.sectorHeader}>
              <span>{item.sector}</span>
              <span className={styles.sectorValues}>
                {formatPercent(item.before, { signed: false })} → <strong>{formatPercent(item.after, { signed: false })}</strong>
              </span>
            </div>
            <div className={styles.sectorTrack}>
              <span className={styles.sectorBefore} style={{ width: `${item.before}%` }} />
              <span className={styles.sectorAfter} style={{ width: `${item.after}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SimulationPage() {
  const { stocks, positions, openCreateForm } = usePortfolio();
  const [action, setAction] = useState<Action>("buy");
  const [selected, setSelected] = useState<string>("");
  const [newTicker, setNewTicker] = useState("");
  const [newName, setNewName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [price, setPrice] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isQuoting, setIsQuoting] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [result, setResult] = useState<SimulationResponse | null>(null);

  const isNewAsset = selected === NEW_ASSET;
  const position = positions.find((p) => p.ticker === selected);

  const options = useMemo(() => {
    const base = [...positions]
      .sort((a, b) => a.ticker.localeCompare(b.ticker))
      .map((p) => ({ value: p.ticker, label: p.ticker, description: p.name, meta: `${formatNumber(p.quantity)} un.` }));
    return action === "buy"
      ? [...base, { value: NEW_ASSET, label: "Novo ativo", description: "Um ativo que ainda não está na carteira", icon: <Sparkles size={16} /> }]
      : base;
  }, [positions, action]);

  function selectAsset(value: string) {
    setSelected(value);
    setErrors({});
    setFormError(null);
    setResult(null);
    const p = positions.find((item) => item.ticker === value);
    setPrice(p ? toText(p.currentPrice) : "");
    setQuantity("");
    if (value !== NEW_ASSET) {
      setNewTicker("");
      setNewName("");
    }
  }

  function changeAction(next: Action) {
    setAction(next);
    setResult(null);
    setErrors({});
    if (next === "sell" && selected === NEW_ASSET) {
      setSelected("");
      setPrice("");
    }
  }

  async function lookupNewAssetQuote() {
    const ticker = newTicker.trim().toUpperCase();
    if (!ticker) {
      setErrors((prev) => ({ ...prev, ticker: "Informe o ticker." }));
      return;
    }
    setIsQuoting(true);
    setErrors((prev) => ({ ...prev, ticker: "" }));
    try {
      const quote = await marketService.getQuote(ticker);
      setNewTicker(ticker);
      setNewName(quote.name);
      setPrice(toText(quote.currentPrice));
    } catch (err) {
      setErrors((prev) => ({ ...prev, ticker: getErrorMessage(err, "Cotação indisponível.") + " Informe o preço manualmente." }));
    } finally {
      setIsQuoting(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const qty = parseDecimal(quantity);
    const unitPrice = parseDecimal(price);
    const ticker = isNewAsset ? newTicker.trim().toUpperCase() : selected;

    if (!selected) nextErrors.asset = "Selecione um ativo.";
    if (isNewAsset && !/^[A-Z0-9][A-Z0-9.\-]{0,11}$/.test(ticker)) nextErrors.ticker = "Informe um ticker válido (ex.: VALE3).";
    if (isNewAsset && positions.some((p) => p.ticker === ticker)) nextErrors.ticker = "Este ativo já está na carteira — selecione-o na lista.";
    if (!Number.isFinite(qty) || qty <= 0) nextErrors.quantity = "Informe uma quantidade maior que zero.";
    else if (action === "sell" && position && qty > position.quantity + 1e-9) {
      nextErrors.quantity = `Você possui ${formatNumber(position.quantity)} ações de ${position.ticker}.`;
    }
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) nextErrors.price = "Informe um preço maior que zero.";

    setErrors(nextErrors);
    setFormError(null);
    if (Object.values(nextErrors).some(Boolean)) return;

    setIsSimulating(true);
    try {
      const response = await simulateOperation({
        stocks,
        action,
        ticker,
        name: isNewAsset ? newName.trim() || ticker : position?.name,
        quantity: qty,
        price: unitPrice,
        // Valor de mercado: cotação atual do ativo da carteira; para ativo novo, o preço informado.
        currentPrice: position?.currentPrice,
      });
      setResult(response);
    } catch (err) {
      setResult(null);
      setFormError(getErrorMessage(err, "Não foi possível simular essa operação."));
    } finally {
      setIsSimulating(false);
    }
  }

  const operationValue = parseDecimal(quantity) * parseDecimal(price);

  return (
    <div className={pageStyles.stack}>
      <PageHeader title="Simulação" subtitle="Veja o impacto de uma compra ou venda hipotética antes de operar. Nada é salvo na carteira." />

      <div className={pageStyles.twoColumns}>
        <Reveal>
          <Card>
            <CardHeader icon={<Wand2 size={18} />} title="Configurar operação" />
            <form className={styles.form} onSubmit={handleSubmit} noValidate>
              <SegmentedControl
                label="Tipo de operação"
                value={action}
                onChange={changeAction}
                fullWidth
                options={[
                  { value: "buy", label: "Comprar", tone: "positive" },
                  { value: "sell", label: "Vender", tone: "negative" },
                ]}
              />

              <Field id="sim-asset" label="Ativo" error={errors.asset}>
                <SelectModal
                  id="sim-asset"
                  value={selected}
                  options={options}
                  onChange={selectAsset}
                  placeholder={positions.length === 0 && action === "sell" ? "Nenhum ativo para vender" : "Selecione um ativo"}
                  modalTitle={action === "buy" ? "Ativo para comprar" : "Ativo para vender"}
                  emptyMessage="Nenhum ativo na carteira."
                  disabled={positions.length === 0 && action === "sell"}
                />
              </Field>

              {isNewAsset && (
                <div className={styles.newAsset}>
                  <div className={styles.tickerRow}>
                    <Field label="Ticker" error={errors.ticker}>
                      <input
                        className={inputClassName}
                        value={newTicker}
                        onChange={(event) => setNewTicker(event.target.value.toUpperCase())}
                        placeholder="VALE3"
                        autoComplete="off"
                        maxLength={12}
                      />
                    </Field>
                    <Button className={styles.quoteButton} icon={<Search size={16} />} onClick={lookupNewAssetQuote} isLoading={isQuoting} loadingText="Buscando...">
                      Cotação
                    </Button>
                  </div>
                  <Field label="Nome da empresa" hint="Opcional">
                    <input className={inputClassName} value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="Vale S.A." autoComplete="off" />
                  </Field>
                </div>
              )}

              <div className={styles.grid}>
                <Field
                  label="Quantidade"
                  error={errors.quantity}
                  hint={action === "sell" && position ? `Disponível: ${formatNumber(position.quantity)}` : undefined}
                >
                  <input className={inputClassName} inputMode="decimal" value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder="100" autoComplete="off" />
                </Field>
                <Field label="Preço por ação (R$)" error={errors.price} hint={position ? `Cotação atual: ${formatCurrency(position.currentPrice)}` : undefined}>
                  <input className={inputClassName} inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="35,50" autoComplete="off" />
                </Field>
              </div>

              {action === "sell" && position && (
                <button type="button" className={styles.linkButton} onClick={() => setQuantity(toText(position.quantity))}>
                  Vender a posição inteira ({formatNumber(position.quantity)})
                </button>
              )}

              {Number.isFinite(operationValue) && operationValue > 0 && (
                <p className={styles.operationTotal}>
                  Valor da operação: <strong>{formatCurrency(operationValue)}</strong>
                </p>
              )}

              {formError && <InlineAlert>{formError}</InlineAlert>}

              <Button type="submit" variant="primary" fullWidth size="lg" icon={<Wand2 size={17} />} isLoading={isSimulating} loadingText="Simulando...">
                Simular
              </Button>
            </form>
          </Card>
        </Reveal>

        <Reveal delay={0.06}>
          <Card aria-live="polite">
            <CardHeader title="Resultado da simulação" subtitle="Comparação da carteira antes e depois da operação" />
            {positions.length === 0 && !result ? (
              <EmptyState
                compact
                title="Carteira vazia"
                description="Simule a compra de um novo ativo ou cadastre suas ações para comparar cenários."
                action={<Button onClick={openCreateForm}>Cadastrar ação</Button>}
              />
            ) : !result ? (
              <EmptyState compact icon={<Wand2 size={22} />} title="Nenhuma simulação ainda" description='Configure a operação e clique em "Simular".' />
            ) : (
              <div className={styles.result}>
                <div className={styles.deltaBanner}>
                  <span>Variação do patrimônio</span>
                  <strong className={result.deltaCurrentValue >= 0 ? "positive" : "negative"}>{formatSignedCurrency(result.deltaCurrentValue)}</strong>
                </div>

                <div className={styles.metrics}>
                  <div className={styles.metricHead}>
                    <span />
                    <span>Antes</span>
                    <span />
                    <span>Depois</span>
                  </div>
                  <MetricRow label="Patrimônio" before={result.before.currentValue} after={result.after.currentValue} format={formatCurrency} highlight />
                  <MetricRow label="Investido" before={result.before.investedValue} after={result.after.investedValue} format={formatCurrency} />
                  <MetricRow label="Resultado" before={result.before.profitLoss} after={result.after.profitLoss} format={formatCurrency} />
                  <MetricRow label="Rentabilidade" before={result.before.profitLossPercent} after={result.after.profitLossPercent} format={(v) => formatPercent(v)} />
                  <div className={styles.metricRow}>
                    <span className={styles.metricLabel}>Concentração</span>
                    <span className={styles.metricBefore}>{RISK_LABEL[result.before.concentrationRisk]}</span>
                    <ArrowRight size={14} className={styles.metricArrow} aria-hidden="true" />
                    <span className={styles.metricAfter}>
                      {RISK_LABEL[result.after.concentrationRisk]}
                      {result.after.topSector && <span className={styles.metricSub}>{result.after.topSector}</span>}
                    </span>
                  </div>
                </div>

                {result.warning && (
                  <InlineAlert tone="warning">
                    <AlertTriangle size={16} aria-hidden="true" /> {result.warning}
                  </InlineAlert>
                )}

                <SectorComparison before={result.before} after={result.after} />
              </div>
            )}
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
