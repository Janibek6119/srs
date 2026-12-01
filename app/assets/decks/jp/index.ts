import n1 from "./n1.json";
import n2 from "./n2.json";
import n3 from "./n3.json";
import n4 from "./n4.json";
import n5 from "./n5.json";

export const japaneseDecks: {
  id: "n5" | "n4" | "n3" | "n2" | "n1";
  label: string;
  cards: [string, string, string][];
}[] = [
  { id: "n5", label: "N5", cards: n5 as [string, string, string][] },
  { id: "n4", label: "N4", cards: n4 as [string, string, string][] },
  { id: "n3", label: "N3", cards: n3 as [string, string, string][] },
  { id: "n2", label: "N2", cards: n2 as [string, string, string][] },
  { id: "n1", label: "N1", cards: n1 as [string, string, string][] },
];
