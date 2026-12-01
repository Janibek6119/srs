import hsk1 from "./hsk1.json";
import hsk2 from "./hsk2.json";
import hsk3 from "./hsk3.json";
import hsk4 from "./hsk4.json";
import hsk5 from "./hsk5.json";
import hsk6 from "./hsk6.json";
import hsk7 from "./hsk7.json";

export const chineseDecks: {
  id: "hsk1" | "hsk2" | "hsk3" | "hsk4" | "hsk5" | "hsk6" | "hsk7";
  label: string;
  cards: [string, string, string][];
}[] = [
  { id: "hsk1", label: "HSK 1", cards: hsk1 as [string, string, string][] },
  { id: "hsk2", label: "HSK 2", cards: hsk2 as [string, string, string][] },
  { id: "hsk3", label: "HSK 3", cards: hsk3 as [string, string, string][] },
  { id: "hsk4", label: "HSK 4", cards: hsk4 as [string, string, string][] },
  { id: "hsk5", label: "HSK 5", cards: hsk5 as [string, string, string][] },
  { id: "hsk6", label: "HSK 6", cards: hsk6 as [string, string, string][] },
  { id: "hsk7", label: "HSK 7", cards: hsk7 as [string, string, string][] },
];
