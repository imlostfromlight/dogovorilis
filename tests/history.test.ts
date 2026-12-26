import { beforeEach, expect, it, vi } from "vitest";
import type { HistoryEntry } from "@/lib/history";

const saved = new Map<string, string>();
let limit = Infinity;

const entry = (createdAt: number, text = "текст"): HistoryEntry => ({
  createdAt,
  text,
  result: { summary: "итог", tasks: [] },
});
const savedIds = () =>
  JSON.parse(saved.get("history-v1") ?? "[]").map(({ createdAt }: HistoryEntry) => createdAt);

beforeEach(() => {
  saved.clear();
  limit = Infinity;
  vi.resetModules();
  vi.stubGlobal("localStorage", {
    getItem: (name: string) => saved.get(name) ?? null,
    removeItem: (name: string) => saved.delete(name),
    setItem: (name: string, value: string) => {
      if (value.length > limit) throw new DOMException("full", "QuotaExceededError");
      saved.set(name, value);
    },
  });
});

it("ставит новые итоги первыми и хранит не больше 20", async () => {
  const { addToHistory } = await import("@/lib/history");
  for (let id = 1; id <= 22; id++) addToHistory(entry(id));
  expect(savedIds()).toEqual(Array.from({ length: 20 }, (_, index) => 22 - index));
});

it("вытесняет старые записи, если в браузере кончилось место", async () => {
  const { addToHistory } = await import("@/lib/history");
  addToHistory(entry(1, "a".repeat(400)));
  limit = 700;
  addToHistory(entry(2, "b".repeat(400)));
  expect(savedIds()).toEqual([2]);
});

it("удаляет одну запись или всю историю", async () => {
  const { addToHistory, clearHistory, removeFromHistory } = await import("@/lib/history");
  addToHistory(entry(1));
  addToHistory(entry(2));
  removeFromHistory(1);
  expect(savedIds()).toEqual([2]);
  clearHistory();
  expect(saved.size).toBe(0);
});

it("не ломается, если сохранённые данные испорчены", async () => {
  saved.set("history-v1", "{не json");
  const { addToHistory } = await import("@/lib/history");
  addToHistory(entry(1));
  expect(savedIds()).toEqual([1]);
});
