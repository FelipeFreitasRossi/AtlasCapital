// frontend/src/lib/storage.ts
// Acesso ao localStorage/sessionStorage que não quebra a aplicação em modo
// privado, em navegadores com armazenamento bloqueado ou com cota cheia.

type StorageKind = "local" | "session";

function getStorage(kind: StorageKind): Storage | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readItem(key: string, kind: StorageKind = "local"): string | null {
  try {
    return getStorage(kind)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeItem(key: string, value: string, kind: StorageKind = "local"): void {
  try {
    getStorage(kind)?.setItem(key, value);
  } catch {
    // Sem armazenamento disponível: segue funcionando apenas em memória.
  }
}

export function removeItem(key: string, kind: StorageKind = "local"): void {
  try {
    getStorage(kind)?.removeItem(key);
  } catch {
    // ignorado: nada a remover
  }
}

export function readJson<T>(key: string, kind: StorageKind = "local"): T | null {
  const raw = readItem(key, kind);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    removeItem(key, kind);
    return null;
  }
}
