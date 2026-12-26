import { useMemo } from "react";
import { createBrowserStore } from "./browser-store";
import type { MeetingResult } from "./meeting";

export type HistoryEntry = {
  /** Время получения итогов, оно же id записи. */
  createdAt: number;
  text: string;
  result: MeetingResult;
};

export const MAX_ENTRIES = 20;

const store = createBrowserStore("history-v1");

function parse(value: string): HistoryEntry[] {
  try {
    return value ? JSON.parse(value) : [];
  } catch {
    return [];
  }
}

function save(entries: HistoryEntry[]): boolean {
  return store.write(entries.length ? JSON.stringify(entries) : "");
}

/** Прежние итоги, новые сверху. */
export function useHistory(): HistoryEntry[] {
  const value = store.useValue();
  return useMemo(() => parse(value), [value]);
}

export function addToHistory(entry: HistoryEntry) {
  let entries = [entry, ...parse(store.read())].slice(0, MAX_ENTRIES);
  // Браузер даёт около 5 МБ. Если место кончилось, вытесняем самые старые записи.
  while (!save(entries) && entries.length > 1) entries = entries.slice(0, -1);
}

export function removeFromHistory(createdAt: number) {
  save(parse(store.read()).filter((entry) => entry.createdAt !== createdAt));
}

export function clearHistory() {
  save([]);
}
