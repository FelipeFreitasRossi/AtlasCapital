// frontend/src/components/Toast/toastStore.ts
// "Caixinha" global de avisos rápidos. Qualquer parte do app chama
// pushToast(...) e o <ToastStack /> desenha.

export type ToastTone = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
  title?: string;
}

type Listener = (toasts: ToastItem[]) => void;

const MAX_VISIBLE = 4;
// Erros ficam mais tempo na tela: dá tempo de ler a causa.
const DURATION_MS: Record<ToastTone, number> = { success: 3600, info: 4200, warning: 6000, error: 7000 };

let toasts: ToastItem[] = [];
const listeners = new Set<Listener>();
const timers = new Map<string, number>();

function emit() {
  listeners.forEach((listener) => listener(toasts));
}

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  listener(toasts);
  return () => {
    listeners.delete(listener);
  };
}

export function pushToast(message: string, tone: ToastTone = "success", title?: string): string {
  // Não empilha o mesmo aviso repetido (ex.: vários cliques seguidos)
  const duplicate = toasts.find((toast) => toast.message === message && toast.tone === tone);
  if (duplicate) {
    scheduleDismiss(duplicate.id, tone);
    return duplicate.id;
  }

  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  toasts = [...toasts, { id, message, tone, title }].slice(-MAX_VISIBLE);
  emit();
  scheduleDismiss(id, tone);
  return id;
}

function scheduleDismiss(id: string, tone: ToastTone) {
  const existing = timers.get(id);
  if (existing) window.clearTimeout(existing);
  timers.set(id, window.setTimeout(() => dismissToast(id), DURATION_MS[tone]));
}

export function dismissToast(id: string) {
  const timer = timers.get(id);
  if (timer) window.clearTimeout(timer);
  timers.delete(id);
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
}
