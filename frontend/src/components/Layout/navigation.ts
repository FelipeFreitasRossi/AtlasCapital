// frontend/src/components/Layout/navigation.ts

import {
  BellRing,
  BookOpen,
  FileBarChart,
  Info,
  LayoutDashboard,
  TrendingUp,
  Wallet,
  Wand2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
  /** Exige login para aparecer. */
  private?: boolean;
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Carteira",
    private: true,
    items: [
      { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/carteira", label: "Minha carteira", icon: Wallet },
      { to: "/relatorios", label: "Relatórios", icon: FileBarChart },
    ],
  },
  {
    title: "Análises",
    private: true,
    items: [
      { to: "/previsao", label: "Previsão", icon: TrendingUp },
      { to: "/simulacao", label: "Simulação", icon: Wand2 },
      { to: "/alertas", label: "Alertas", icon: BellRing },
    ],
  },
  {
    title: "Ajuda",
    items: [
      { to: "/documentacao", label: "Documentação", icon: BookOpen },
      { to: "/sobre", label: "Sobre", icon: Info },
    ],
  },
];
