// frontend/src/components/ui/SelectModal.tsx
//
// Seletor único com busca. Substitui três componentes que faziam a mesma
// coisa com comportamentos diferentes (StockSelector em dropdown,
// StockSelectorModal e ModalSelector).

import { useMemo, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Modal } from "./Modal";
import fieldStyles from "./Field.module.css";
import styles from "./SelectModal.module.css";
import { cx } from "./cx";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  meta?: ReactNode;
  icon?: ReactNode;
}

interface SelectModalProps {
  id?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  modalTitle: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  searchable?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

function normalize(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function SelectModal({
  id,
  value,
  options,
  onChange,
  placeholder = "Selecione...",
  modalTitle,
  searchPlaceholder = "Buscar...",
  emptyMessage = "Nenhuma opção encontrada.",
  disabled = false,
  searchable = true,
  ...aria
}: SelectModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const selected = options.find((option) => option.value === value);

  const filtered = useMemo(() => {
    const term = normalize(query.trim());
    if (!term) return options;
    return options.filter((option) => normalize(`${option.label} ${option.description ?? ""}`).includes(term));
  }, [options, query]);

  function close() {
    setIsOpen(false);
    setQuery("");
  }

  function choose(nextValue: string) {
    onChange(nextValue);
    close();
  }

  function focusOption(index: number) {
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("button");
    if (!buttons || buttons.length === 0) return;
    buttons[Math.max(0, Math.min(buttons.length - 1, index))].focus();
  }

  function handleListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const buttons = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusOption(index + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (index <= 0) searchRef.current?.focus();
      else focusOption(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusOption(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusOption(buttons.length - 1);
    }
  }

  return (
    <>
      <button
        id={id}
        type="button"
        className={cx(fieldStyles.input, styles.trigger)}
        onClick={() => setIsOpen(true)}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        {...aria}
      >
        {selected?.icon && <span className={styles.triggerIcon} aria-hidden="true">{selected.icon}</span>}
        <span className={cx(styles.triggerText, !selected && styles.placeholder)}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown size={18} className={styles.chevron} aria-hidden="true" />
      </button>

      <Modal isOpen={isOpen} onClose={close} title={modalTitle} size="sm" initialFocusRef={searchable ? searchRef : undefined}>
        {searchable && (
          <div className={styles.searchWrapper}>
            <Search size={17} className={styles.searchIcon} aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              className={cx(fieldStyles.input, styles.search)}
              placeholder={searchPlaceholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  focusOption(0);
                } else if (event.key === "Enter" && filtered.length > 0) {
                  event.preventDefault();
                  choose(filtered[0].value);
                }
              }}
              aria-label={searchPlaceholder}
              autoComplete="off"
            />
          </div>
        )}

        {filtered.length === 0 ? (
          <p className={styles.empty}>{emptyMessage}</p>
        ) : (
          <ul className={styles.list} ref={listRef} onKeyDown={handleListKeyDown} aria-label={modalTitle}>
            {filtered.map((option) => {
              const isSelected = option.value === value;
              return (
                <li key={option.value}>
                  <button
                    type="button"
                    className={cx(styles.option, isSelected && styles.selected)}
                    onClick={() => choose(option.value)}
                    aria-pressed={isSelected}
                    data-autofocus={!searchable && isSelected ? true : undefined}
                  >
                    {option.icon && <span className={styles.optionIcon} aria-hidden="true">{option.icon}</span>}
                    <span className={styles.optionText}>
                      <span className={styles.optionLabel}>{option.label}</span>
                      {option.description && <span className={styles.optionDescription}>{option.description}</span>}
                    </span>
                    {option.meta && <span className={styles.optionMeta}>{option.meta}</span>}
                    {isSelected && <Check size={17} className={styles.check} aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Modal>
    </>
  );
}
