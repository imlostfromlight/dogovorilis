import { describe, expect, it } from "vitest";
import type { Task } from "@/lib/meeting";
import { findQuote, splitByQuotes } from "@/lib/quotes";

const found = (text: string, quote: string) => {
  const range = findQuote(text, quote);
  return range && text.slice(range.start, range.end);
};

describe("findQuote", () => {
  it("находит дословную цитату", () => {
    expect(found("Итак. Аня подготовит макет, Борис проверит форму.", "Аня подготовит макет")).toBe(
      "Аня подготовит макет",
    );
  });

  it("не обращает внимания на регистр, ё, кавычки, тире и переносы, но возвращает оригинал", () => {
    const text = "Марина:  Пётр  проверит\n«Форму» — сегодня.";
    expect(found(text, 'петр проверит "форму" - сегодня')).toBe("Пётр  проверит\n«Форму» — сегодня");
  });

  it("не принимает знаки в цитате за команды поиска", () => {
    expect(found("Бюджет (план) $5.00? Да.", "бюджет (план) $5.00?")).toBe("Бюджет (план) $5.00?");
    expect(found("Бюджет 5x00", "5.00")).toBeNull();
  });

  it("возвращает null, если такого не говорили или цитата пустая", () => {
    expect(findQuote("Аня подготовит макет.", "Аня подготовит отчёт")).toBeNull();
    expect(findQuote("Аня подготовит макет.", "  ")).toBeNull();
  });
});

describe("splitByQuotes", () => {
  const task = (start: number, end: number): Task => ({
    title: "",
    assignee: null,
    deadline: null,
    quote: { start, end },
  });

  it("режет пересекающиеся цитаты и не теряет текст", () => {
    const segments = splitByQuotes("0123456789", [task(2, 6), task(4, 8)]);
    expect(segments.map(({ text, taskIndexes }) => [text, taskIndexes])).toEqual([
      ["01", []],
      ["23", [0]],
      ["45", [0, 1]],
      ["67", [1]],
      ["89", []],
    ]);
  });
});
