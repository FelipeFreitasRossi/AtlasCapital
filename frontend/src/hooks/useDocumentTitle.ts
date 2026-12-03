// frontend/src/hooks/useDocumentTitle.ts

import { useEffect } from "react";

export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title ? `${title} · AtlasCapital` : "AtlasCapital · Gestão de carteira";
  }, [title]);
}
