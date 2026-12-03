// frontend/src/components/StockForm/StockForm.tsx
//
// Cadastro/edição de ação.
// - Busca a cotação REAL pelo ticker e preenche nome e preço atual.
// - Mensagens de validação em português, por campo, vindas do front e do back.
// - Bloqueia envio duplo e não permite data de compra futura.

import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Search } from "lucide-react";
import { DateField } from "../DateField/DateField";
import { Button, Field, InlineAlert, Modal, inputClassName } from "../ui";
import { marketService } from "../../services/stockService";
import { ApiError, getErrorMessage } from "../../lib/http";
import { formatCurrency, formatPercent, parseDecimal, todayIso } from "../../lib/format";
import { stockFormSchema } from "./stockFormSchema";
import type { StockFormValues } from "./stockFormSchema";
import type { StockInput, StockQuote, StockWithMetrics } from "../../types/stock";
import styles from "./StockForm.module.css";

interface StockFormProps {
  initialData: StockWithMetrics | null;
  onCancel: () => void;
  onSubmit: (data: StockInput) => Promise<void>;
}

function toText(value: number | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? String(value).replace(".", ",") : "";
}

function toDefaultValues(stock: StockWithMetrics | null): StockFormValues {
  return {
    ticker: stock?.ticker ?? "",
    name: stock?.name ?? "",
    quantity: toText(stock?.quantity),
    buyPrice: toText(stock?.buyPrice),
    currentPrice: stock?.priceSource === "manual" ? toText(stock.currentPrice) : "",
    purchaseDate: stock?.purchaseDate ?? "",
  };
}

const FIELD_NAMES = ["ticker", "name", "quantity", "buyPrice", "currentPrice", "purchaseDate"] as const;

export function StockForm({ initialData, onCancel, onSubmit }: StockFormProps) {
  const isEditing = initialData !== null;
  const tickerRef = useRef<HTMLInputElement | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [isQuoting, setIsQuoting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<StockFormValues>({
    resolver: zodResolver(stockFormSchema),
    defaultValues: toDefaultValues(initialData),
    mode: "onTouched",
  });

  const tickerField = register("ticker");

  async function lookupQuote() {
    const ticker = getValues("ticker").trim().toUpperCase();
    setQuote(null);
    setQuoteError(null);
    if (!ticker) {
      setError("ticker", { message: "Informe o ticker para buscar a cotação." });
      return;
    }
    setIsQuoting(true);
    try {
      const result = await marketService.getQuote(ticker);
      setQuote(result);
      setValue("ticker", ticker);
      setValue("name", result.name, { shouldValidate: true });
      setValue("currentPrice", toText(result.currentPrice), { shouldValidate: true });
    } catch (error) {
      setQuoteError(getErrorMessage(error, "Cotação indisponível no momento."));
    } finally {
      setIsQuoting(false);
    }
  }

  async function onValid(values: StockFormValues) {
    setFormError(null);
    const currentPrice = values.currentPrice ? parseDecimal(values.currentPrice) : undefined;
    try {
      await onSubmit({
        ticker: values.ticker.trim().toUpperCase(),
        name: values.name.trim() || values.ticker.trim().toUpperCase(),
        quantity: parseDecimal(values.quantity),
        buyPrice: parseDecimal(values.buyPrice),
        currentPrice,
        purchaseDate: values.purchaseDate,
      });
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
        for (const name of FIELD_NAMES) {
          const message = error.fieldErrors[name];
          if (message) setError(name, { message });
        }
      }
      setFormError(getErrorMessage(error, "Não foi possível salvar a ação."));
    }
  }

  return (
    <Modal
      isOpen
      onClose={onCancel}
      title={isEditing ? `Editar ${initialData.ticker}` : "Nova ação"}
      description="O preço atual é buscado automaticamente pela cotação do mercado."
      dismissible={!isSubmitting}
      initialFocusRef={tickerRef}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form="stock-form" isLoading={isSubmitting} loadingText="Salvando...">
            {isEditing ? "Salvar alterações" : "Adicionar à carteira"}
          </Button>
        </>
      }
    >
      <form id="stock-form" className={styles.form} onSubmit={handleSubmit(onValid)} noValidate>
        {formError && <InlineAlert>{formError}</InlineAlert>}

        <div className={styles.tickerRow}>
          <Field label="Ticker" error={errors.ticker?.message} hint="Código na B3, ex.: PETR4, VALE3, BOVA11">
            <input
              className={`${inputClassName} ${styles.tickerInput}`}
              placeholder="PETR4"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={12}
              {...tickerField}
              ref={(element: HTMLInputElement | null) => {
                tickerField.ref(element);
                tickerRef.current = element;
              }}
              onBlur={(event) => {
                event.target.value = event.target.value.trim().toUpperCase();
                void tickerField.onBlur(event);
              }}
            />
          </Field>
          <Button
            className={styles.quoteButton}
            icon={<Search size={16} />}
            onClick={lookupQuote}
            isLoading={isQuoting}
            loadingText="Buscando..."
          >
            Buscar cotação
          </Button>
        </div>

        {quote && (
          <InlineAlert tone="success">
            {quote.name}: {formatCurrency(quote.currentPrice)} ({formatPercent(quote.changePercent * 100)} no dia)
          </InlineAlert>
        )}
        {quoteError && <InlineAlert tone="warning">{quoteError} Você pode informar o preço atual manualmente.</InlineAlert>}

        <Field label="Nome da empresa" error={errors.name?.message} hint="Opcional — preenchido pela cotação">
          <input className={inputClassName} placeholder="Petróleo Brasileiro S.A." autoComplete="off" {...register("name")} />
        </Field>

        <div className={styles.grid}>
          <Field label="Quantidade" error={errors.quantity?.message}>
            <input className={inputClassName} inputMode="decimal" placeholder="100" autoComplete="off" {...register("quantity")} />
          </Field>
          <Field label="Preço de compra (R$)" error={errors.buyPrice?.message}>
            <input className={inputClassName} inputMode="decimal" placeholder="35,50" autoComplete="off" {...register("buyPrice")} />
          </Field>
        </div>

        <div className={styles.grid}>
          <Field id="stock-purchase-date" label="Data da compra" error={errors.purchaseDate?.message}>
            <Controller
              name="purchaseDate"
              control={control}
              render={({ field }) => (
                <DateField
                  id="stock-purchase-date"
                  aria-invalid={errors.purchaseDate ? true : undefined}
                  aria-describedby={errors.purchaseDate ? "stock-purchase-date-error" : undefined}
                  value={field.value}
                  onChange={(value) => {
                    field.onChange(value);
                    field.onBlur();
                  }}
                  max={todayIso()}
                  allowClear={false}
                  placeholder="DD/MM/AAAA"
                  modalTitle="Data da compra"
                />
              )}
            />
          </Field>
          <Field
            label="Preço atual (R$)"
            error={errors.currentPrice?.message}
            hint="Usado só se a cotação online estiver indisponível"
          >
            <input className={inputClassName} inputMode="decimal" placeholder="Automático" autoComplete="off" {...register("currentPrice")} />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
