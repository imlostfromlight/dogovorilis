import type { QuoteRange, Task } from "./meeting";

/**
 * Превращает цитату в шаблон поиска, в котором не важны регистр, ё/е, тип кавычек
 * и тире, количество пробелов: модель часто меняет их при копировании.
 */
function toPattern(quote: string): RegExp {
  const source = quote
    .trim()
    .replace(/\s+|[её]|[«»“”„"]|[‐‑–—−-]|[\\^$.*+?()[\]{}|/]/gi, (match) => {
      if (/\s/.test(match)) return "\\s+";
      if (/[её]/i.test(match)) return "[её]";
      if (/[«»“”„"]/.test(match)) return '[«»“”„"]';
      if (/[‐‑–—−-]/.test(match)) return "[‐‑–—−\\-]";
      return `\\${match}`;
    });
  return new RegExp(source, "iu");
}

/** Находит цитату в тексте. null означает, что модель её придумала или исказила. */
export function findQuote(text: string, quote: string): QuoteRange | null {
  if (quote.trim() === "") return null;

  const match = toPattern(quote).exec(text);
  return match && { start: match.index, end: match.index + match[0].length };
}

export type Segment = { text: string; start: number; taskIndexes: number[] };

/** Режет текст на куски по границам цитат. Одна фраза может относиться к нескольким задачам. */
export function splitByQuotes(text: string, tasks: Task[]): Segment[] {
  const borders = new Set([0, text.length]);
  for (const { quote } of tasks) {
    if (quote) borders.add(quote.start).add(quote.end);
  }
  const points = [...borders].sort((a, b) => a - b);

  return points.slice(0, -1).map((start, i) => {
    const end = points[i + 1];
    return {
      text: text.slice(start, end),
      start,
      taskIndexes: tasks.flatMap(({ quote }, index) =>
        quote && quote.start <= start && quote.end >= end ? [index] : [],
      ),
    };
  });
}
