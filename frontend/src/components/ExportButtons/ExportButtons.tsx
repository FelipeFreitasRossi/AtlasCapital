// frontend/src/components/ExportButtons/ExportButtons.tsx
// Exportação em PDF, Excel e CSV, com estado de carregamento por formato
// (as bibliotecas são baixadas sob demanda) e aviso de erro.

import { useState } from "react";
import { FileDown, FileSpreadsheet, FileText } from "lucide-react";
import { downloadReport } from "../../services/reportService";
import type { ReportFormat } from "../../services/reportService";
import { getErrorMessage } from "../../lib/http";
import { pushToast } from "../Toast/toastStore";
import { Button } from "../ui";
import type { StockWithMetrics } from "../../types/stock";
import styles from "./ExportButtons.module.css";

const FORMATS: { format: ReportFormat; label: string; icon: typeof FileText; variant: "primary" | "secondary" }[] = [
  { format: "pdf", label: "PDF", icon: FileText, variant: "primary" },
  { format: "xlsx", label: "Excel", icon: FileSpreadsheet, variant: "secondary" },
  { format: "csv", label: "CSV", icon: FileDown, variant: "secondary" },
];

export function ExportButtons({ stocks }: { stocks: StockWithMetrics[] }) {
  const [busy, setBusy] = useState<ReportFormat | null>(null);
  const isEmpty = stocks.length === 0;

  async function handleExport(format: ReportFormat, label: string) {
    setBusy(format);
    try {
      await downloadReport(format, stocks);
      pushToast(`Relatório ${label} gerado.`, "success");
    } catch (error) {
      pushToast(getErrorMessage(error, `Não foi possível gerar o ${label}.`), "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={styles.wrapper}>
      {FORMATS.map(({ format, label, icon: Icon, variant }) => (
        <Button
          key={format}
          variant={variant}
          icon={<Icon size={16} />}
          disabled={isEmpty || (busy !== null && busy !== format)}
          isLoading={busy === format}
          loadingText="Gerando..."
          onClick={() => handleExport(format, label)}
          title={isEmpty ? "Cadastre ações para exportar" : `Baixar relatório em ${label}`}
        >
          Baixar {label}
        </Button>
      ))}
      {isEmpty && <p className={styles.hint}>Cadastre ações para liberar a exportação.</p>}
    </div>
  );
}
