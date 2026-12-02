import tier1 from "./tier1.json";
import tier2 from "./tier2.json";
import tier3 from "./tier3.json";
import tier4 from "./tier4.json";
import tier5 from "./tier5.json";

export const cantoneseDecks: {
  id: "tier1" | "tier2" | "tier3" | "tier4" | "tier5";
  label: string;
  cards: [string, string, string][];
}[] = [
  { id: "tier1", label: "Tier 1 (1–500)", cards: tier1 as [string, string, string][] },
  { id: "tier2", label: "Tier 2 (501–1000)", cards: tier2 as [string, string, string][] },
  { id: "tier3", label: "Tier 3 (1001–1800)", cards: tier3 as [string, string, string][] },
  { id: "tier4", label: "Tier 4 (1801–3200)", cards: tier4 as [string, string, string][] },
  { id: "tier5", label: "Tier 5 (3201–5000)", cards: tier5 as [string, string, string][] },
];
