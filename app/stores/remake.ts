import z from "zod";

export class Card {
  /** e.g. foreign word */
  word: string;
  /** e.g. romanization or kana or pinyin etc */
  spell: string;
  /** e.g. meaning in home language */
  meaning: string;
  constructor(word: string, spell: string, meaning: string) {
    this.word = word;
    this.spell = spell;
    this.meaning = meaning;
  }
  toJSON(): [string, string, string] {
    return [this.word, this.spell, this.meaning];
  }
  static fromJSON(row: [string, string, string]) {
    return new Card(row[0], row[1], row[2]);
  }
}

export class CardPool {
  private ids: Set<number>;
  constructor(ids: number[]) {
    this.ids = new Set(ids);
  }
  toJSON() {
    return Array.from(this.ids);
  }
  static fromJSON(json: number[]) {
    return new CardPool(json);
  }
  getRandom(): number | null {
    const index = Math.floor(Math.random() * this.ids.size);
    return this.ids.values().drop(index).next().value ?? null;
  }
  popRandom(): number | null {
    const id = this.getRandom();
    if (id === null) return null;
    this.ids.delete(id);
    return id;
  }
  add(id: number) {
    const added = !this.ids.has(id);
    this.ids.add(id);
    return added;
  }
  delete(id: number) {
    return this.ids.delete(id);
  }
  has(id: number) {
    return this.ids.has(id);
  }
  get size() {
    return this.ids.size;
  }
}

export class Game {
  deck: Card[];
  spaces: number[];
  randomPool: CardPool;
  capturedPool: CardPool;
  finishedPool: CardPool;
  currentCardId: number | undefined;
  cardsLastSpaceIndex: Map<number, number | "end">;
  cardsAppointedTurn: Map<number, number>;
  turn: number;
  stats: {
    historyCaptured: number[];
    historyFinished: number[];
  };
  settings: {
    hardMode: boolean;
  };
  static __SCHEMA__ = z.object({
    deck: z.array(z.tuple([z.string(), z.string(), z.string()])).min(2),
    spaces: z.array(z.number().int().positive()).min(2),
    randomPool: z.array(z.number().int()),
    capturedPool: z.array(z.number().int()),
    finishedPool: z.array(z.number().int()),
    currentCardId: z.number().int().optional(),
    cardsLastSpaceIndex: z.record(z.number().int(), z.union([z.number().int(), z.literal("end")])),
    cardsAppointedTurn: z.record(z.number().int(), z.number().int().positive()),
    turn: z.number().int().positive().optional(),
    stats: z.object({
      historyCaptured: z.array(z.number().int()),
      historyFinished: z.array(z.number().int()),
    }),
    settings: z.object({
      hardMode: z.boolean(),
    }),
  });
  constructor(
    deck: Card[],
    spaces: number[],
    randomPool: number[],
    capturedPool: number[],
    finishedPool: number[],
    currentCardId: number | undefined,
    cardsLastSpaceIndex: Record<number | string, number | "end">,
    cardsAppointedTurn: Record<number | string, number>,
    turn: number | undefined,
    stats: {
      historyCaptured: number[];
      historyFinished: number[];
    },
    settings: {
      hardMode: boolean;
    },
  ) {
    if (deck.length < 2) throw new Error("Deck must have at least 2 cards");
    this.deck = [...deck];
    if (!spaces.every((s) => s > 0)) throw new Error("Spaces must be positive");
    this.spaces = [...spaces];
    if (!randomPool.every((id) => id >= 0 && id < deck.length)) throw new Error("Random pool ids out of bounds");
    this.randomPool = new CardPool(randomPool);
    this.capturedPool = new CardPool(capturedPool);
    this.finishedPool = new CardPool(finishedPool);
    this.cardsLastSpaceIndex = new Map(
      Object.entries(cardsLastSpaceIndex).map(([idStr, spaceIndexOrEnd]) => {
        const id = parseInt(idStr);
        if (isNaN(id) || id < 0) throw new Error(`Invalid id: ${idStr}`);
        return [id, spaceIndexOrEnd];
      }),
    );
    this.cardsAppointedTurn = new Map(
      Object.entries(cardsAppointedTurn).map(([idStr, turn]) => {
        const id = parseInt(idStr);
        if (isNaN(id) || id < 0) throw new Error(`Invalid id: ${idStr}`);
        return [id, turn];
      }),
    );
    this.stats = stats;
    this.currentCardId = currentCardId;
    this.settings = settings;
    if (turn === undefined) {
      if (this.currentCardId !== undefined) throw new Error("Data corruption!");
      this.turn = 1;
      const randomId = this.randomPool.popRandom();
      if (randomId === null) throw new Error("No random pool items left");
      this.currentCardId = randomId;
      this.capturedPool.add(randomId);
    } else if (turn < 1) throw new Error("Turn must be positive");
    else this.turn = turn;
    this.noteHistory();
  }
  static create(decks: Card[][], spaces: number[], settings: { hardMode: boolean }) {
    const deck = decks.flat();
    return new Game(
      deck,
      spaces,
      Array.from({ length: deck.length }, (_, i) => i),
      [],
      [],
      undefined,
      {},
      {},
      undefined,
      {
        historyCaptured: [],
        historyFinished: [],
      },
      settings,
    );
  }
  toJSON(): z.input<(typeof Game)["__SCHEMA__"]> {
    return {
      deck: this.deck.map((card) => card.toJSON()),
      spaces: this.spaces,
      randomPool: this.randomPool.toJSON(),
      capturedPool: this.capturedPool.toJSON(),
      finishedPool: this.finishedPool.toJSON(),
      currentCardId: this.currentCardId,
      cardsLastSpaceIndex: Object.fromEntries(this.cardsLastSpaceIndex.entries()),
      cardsAppointedTurn: Object.fromEntries(this.cardsAppointedTurn.entries()),
      turn: this.turn,
      stats: this.stats,
      settings: this.settings,
    };
  }
  static fromJSON(json: unknown) {
    const data = Game.__SCHEMA__.parse(json);
    return new Game(
      data.deck.map((card) => Card.fromJSON(card)),
      data.spaces,
      data.randomPool,
      data.capturedPool,
      data.finishedPool,
      data.currentCardId,
      data.cardsLastSpaceIndex,
      data.cardsAppointedTurn,
      data.turn,
      data.stats,
      data.settings,
    );
  }
  get gameOngoing() {
    return this.currentCardId !== undefined;
  }
  invokeNext() {
    this.turn++;
    const due = this.cardsAppointedTurn.entries().find(([, turn]) => turn <= this.turn);
    if (due !== undefined) {
      this.currentCardId = due[0];
      return true;
    }
    const randomId = this.randomPool.popRandom();
    if (randomId !== null) {
      this.capturedPool.add(randomId);
      this.currentCardId = randomId;
      return true;
    }
    const dueLaterId = this.capturedPool.getRandom();
    if (dueLaterId !== null) {
      this.currentCardId = dueLaterId;
      return true;
    }
    return false;
  }
  get currentCard() {
    if (this.currentCardId === undefined) return null;
    const card = this.deck[this.currentCardId];
    if (!card) throw new TypeError("DATA_INTEGRITY: Current card id not found in deck");
    return {
      id: this.currentCardId,
      card,
      lastSpaceIndex: this.cardsLastSpaceIndex.get(this.currentCardId) ?? null,
    };
  }
  get currentCardLastSpaceIndex() {
    if (this.currentCardId === undefined) return null;
    return this.cardsLastSpaceIndex.get(this.currentCardId) ?? null;
  }
  get gameEnded() {
    return this.randomPool.size === 0 && this.capturedPool.size === 0;
  }
  verdict(value: number | "end" | "bad" | "good") {
    const currentCard = this.currentCard;
    if (!currentCard) throw new TypeError("No current card");
    const { id, lastSpaceIndex } = currentCard;
    if (value === "bad") value = 0; // start over
    if (value === "good") {
      if (lastSpaceIndex === null) {
        // first step. Card is in the random pool
        this.randomPool.delete(id);
        this.capturedPool.add(id);
        value = 0;
      } else if (typeof lastSpaceIndex === "number") {
        // not first step, card surely in the random pool already
        value = lastSpaceIndex + 1;
        if (value === this.spaces.length) value = "end";
      } else value = "end";
    }
    this.cardsLastSpaceIndex.set(id, value);
    if (value === "end") {
      this.cardsAppointedTurn.delete(id);
      this.capturedPool.delete(id);
      this.finishedPool.add(id);
    } else this.cardsAppointedTurn.set(id, this.turn + this.spaces[value]!);
    const noCardsLet = !this.invokeNext();
    if (noCardsLet) this.currentCardId = undefined;
    this.noteHistory();
  }
  private noteHistory() {
    const pool = this.capturedPool.size + this.finishedPool.size;
    const finished = this.finishedPool.size;
    const i = this.turn - 1;
    if (i < 0 || i > this.stats.historyCaptured.length) return;
    if (i < this.stats.historyCaptured.length && this.currentCardId !== undefined) return;
    this.stats.historyCaptured[i] = pool;
    this.stats.historyFinished[i] = finished;
  }
}

const DEFAULT_SAVE_NAME = "Game";

export type Savegame = {
  id: string;
  name: string;
  game: ReturnType<Game["toJSON"]>;
};

const SavegameSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  game: Game.__SCHEMA__,
});

function copyGame(game: Savegame["game"]): Savegame["game"] {
  return JSON.parse(JSON.stringify(game)) as Savegame["game"];
}

function snapshot(game: { toJSON(): Savegame["game"] }): Savegame["game"] {
  return copyGame(game.toJSON());
}

function readSaves(value: unknown): Savegame[] {
  if (!Array.isArray(value)) return [];
  const saves: Savegame[] = [];
  for (const item of value) {
    const parsed = SavegameSchema.safeParse(item);
    if (parsed.success) saves.push(parsed.data);
  }
  return saves;
}

function blankState() {
  return {
    saves: [] as Savegame[],
    activeSaveId: undefined as string | undefined,
  };
}

export const useRemakeStore = defineStore(
  "remake",
  () => {
    const saves = ref<Savegame[]>([]);
    const activeSaveId = ref<string | undefined>(undefined);
    const live = ref<Game | undefined>(undefined);
    let applying = false;
    function writeLive() {
      const current = live.value;
      const id = activeSaveId.value;
      if (applying || !current || !id) return;
      const next = snapshot(current);
      const index = saves.value.findIndex((save) => save.id === id);
      const row = saves.value[index];
      if (!row) return;
      saves.value[index] = { ...row, game: next };
    }
    function loadLive(id: string | undefined) {
      if (!id) {
        applying = true;
        live.value = undefined;
        applying = false;
        return;
      }
      const save = saves.value.find((item) => item.id === id);
      if (!save) {
        if (saves.value.length > 0) activeSaveId.value = undefined;
        return;
      }
      applying = true;
      live.value = Game.fromJSON(copyGame(save.game));
      applying = false;
    }
    watch(
      () => [activeSaveId.value, saves.value.length] as const,
      () => loadLive(activeSaveId.value),
      { flush: "sync", immediate: true },
    );
    const game = computed(() => live.value);
    const createGame = (
      name: string,
      decks: [string, string, string][][],
      spaces: number[],
      settings: { hardMode: boolean },
    ) => {
      const created = Game.create(
        decks.map((deck) => deck.map((card) => Card.fromJSON(card))),
        spaces,
        settings,
      );
      const id = crypto.randomUUID();
      saves.value = [...saves.value, { id, name: name.trim() || DEFAULT_SAVE_NAME, game: snapshot(created) }];
      activeSaveId.value = id;
    };
    const openSave = (id: string) => {
      if (!saves.value.some((save) => save.id === id)) return;
      if (activeSaveId.value !== id) activeSaveId.value = id;
    };
    const play = (value: number | "end" | "bad" | "good") => {
      live.value?.verdict(value);
      writeLive();
    };
    const syncActive = () => writeLive();
    const deleteSave = (id: string) => {
      saves.value = saves.value.filter((save) => save.id !== id);
      if (activeSaveId.value === id) activeSaveId.value = undefined;
    };
    const resetGame = () => {
      const current = live.value;
      if (!current) return;
      applying = true;
      live.value = Game.create([current.deck], current.spaces, { hardMode: current.settings.hardMode });
      applying = false;
      writeLive();
    };
    const importSave = (raw: unknown) => {
      const record = raw !== null && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
      const named = record !== null && "game" in record;
      const created = Game.fromJSON(named ? record.game : raw);
      const given = named && typeof record.name === "string" ? record.name.trim() : "";
      const id = crypto.randomUUID();
      saves.value = [...saves.value, { id, name: given || DEFAULT_SAVE_NAME, game: snapshot(created) }];
    };
    return {
      saves,
      activeSaveId,
      game,
      createGame,
      openSave,
      play,
      syncActive,
      deleteSave,
      resetGame,
      importSave,
    };
  },
  {
    persist: {
      storage: localStorage,
      serializer: {
        serialize: (state) =>
          JSON.stringify({
            saves: state.saves,
            activeSaveId: state.activeSaveId,
          }),
        deserialize: (raw) => {
          try {
            const data = JSON.parse(raw) as { saves?: unknown; activeSaveId?: unknown };
            const saves = readSaves(data.saves);
            let activeSaveId = typeof data.activeSaveId === "string" ? data.activeSaveId : undefined;
            if (!saves.some((save) => save.id === activeSaveId)) activeSaveId = undefined;
            return { saves, activeSaveId };
          } catch {
            return blankState();
          }
        },
      },
    },
  },
);
