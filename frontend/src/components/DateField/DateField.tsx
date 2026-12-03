// frontend/src/components/DateField/DateField.tsx
//
// Campo de data com calendário em modal. Agora é um <button> de verdade
// (antes era uma <div> sem suporte a teclado), com o tema do calendário
// aplicado (o CSS do tema só era importado por um componente que não era usado)
// e sem depender de um contexto global.

import { useMemo, useState } from "react";
import { DayPicker } from "react-day-picker";
import { ptBR } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import "react-day-picker/style.css";
import "./calendar-theme.css";
import { Button, Modal, cx, inputClassName } from "../ui";
import { formatIsoDay, todayIso } from "../../lib/format";
import styles from "./DateField.module.css";

interface DateFieldProps {
  id?: string;
  value: string; // "AAAA-MM-DD" ou ""
  onChange: (value: string) => void;
  placeholder?: string;
  modalTitle?: string;
  /** Data máxima permitida (AAAA-MM-DD). */
  max?: string;
  allowClear?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

function parseIso(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  // Meio-dia local evita que o fuso desloque o dia.
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
}

function toIso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function DateField({
  id,
  value,
  onChange,
  placeholder = "Selecione uma data",
  modalTitle = "Selecione a data",
  max,
  allowClear = true,
  ...aria
}: DateFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selected = parseIso(value);
  const maxDate = useMemo(() => (max ? parseIso(max) : undefined), [max]);
  const [month, setMonth] = useState<Date>(selected ?? maxDate ?? new Date());

  function open() {
    setMonth(selected ?? maxDate ?? new Date());
    setIsOpen(true);
  }

  function handleSelect(date: Date | undefined) {
    if (!date) return;
    onChange(toIso(date));
    setIsOpen(false);
  }

  const todayValue = todayIso();
  const canPickToday = !max || todayValue <= max;

  return (
    <>
      <button
        id={id}
        type="button"
        className={cx(inputClassName, styles.trigger)}
        onClick={open}
        aria-haspopup="dialog"
        {...aria}
      >
        <span className={value ? styles.value : styles.placeholder}>{value ? formatIsoDay(value) : placeholder}</span>
        <CalendarDays size={18} className={styles.icon} aria-hidden="true" />
      </button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={modalTitle}
        size="sm"
        footer={
          <>
            {allowClear && value && (
              <Button
                variant="ghost"
                onClick={() => {
                  onChange("");
                  setIsOpen(false);
                }}
              >
                Limpar
              </Button>
            )}
            {canPickToday && (
              <Button variant="secondary" onClick={() => handleSelect(parseIso(todayValue))}>
                Hoje
              </Button>
            )}
          </>
        }
      >
        <div className={styles.calendar}>
          <DayPicker
            mode="single"
            locale={ptBR}
            selected={selected}
            onSelect={handleSelect}
            month={month}
            onMonthChange={setMonth}
            captionLayout="dropdown"
            startMonth={new Date(1990, 0)}
            endMonth={maxDate ?? new Date(new Date().getFullYear() + 1, 11)}
            disabled={maxDate ? { after: maxDate } : undefined}
            showOutsideDays
            fixedWeeks
            autoFocus
          />
        </div>
      </Modal>
    </>
  );
}
