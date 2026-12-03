// frontend/src/hooks/useOnboarding.ts
//
// Antes, `hasSeenOnboarding` começava sempre como `false` e só era lido do
// localStorage num useEffect. Resultado: no primeiro render o OnboardingGate
// redirecionava para /onboarding, que via "já visto" e fazia
// window.location.href = "/" — recarregando a página em LOOP para quem já
// tinha visto as boas-vindas. Agora o valor é lido de forma síncrona.

import { useCallback, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { readItem, writeItem } from "../lib/storage";

const STORAGE_KEY_PREFIX = "atlascapital:onboarding_seen:";

function storageKey(userId: string) {
  return `${STORAGE_KEY_PREFIX}${userId}`;
}

export function useOnboarding() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  // Força nova leitura depois de marcar como visto
  const [version, setVersion] = useState(0);

  const hasSeenOnboarding = useMemo(() => {
    void version;
    return userId ? readItem(storageKey(userId)) === "true" : false;
  }, [userId, version]);

  const markOnboardingAsSeen = useCallback(() => {
    if (!userId) return;
    writeItem(storageKey(userId), "true");
    setVersion((v) => v + 1);
  }, [userId]);

  return { hasSeenOnboarding, markOnboardingAsSeen };
}
