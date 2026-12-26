import type { MeetingResult } from "./meeting";
import { groupByPerson } from "./people";

export type ExportTask = {
  title: string;
  assignee: string | null;
  deadline: string | null;
  quote: string | null;
};

/**
 * Итоги в виде, понятном без приложения: вместо индексов в тексте — сами цитаты.
 * Цитаты нужны программам (JSON, API). В файлах для людей задача дана только пересказом.
 * Если пользователь убрал раздел целиком, поля нет. Пустой tasks значит, что задач не было.
 */
export type ExportData = { summary?: string; tasks?: ExportTask[] };

/** Что пользователь убрал из итогов перед копированием и экспортом. */
export type Removed = { summary: boolean; tasks: ReadonlySet<number> };

export const NOTHING_REMOVED: Removed = { summary: false, tasks: new Set() };

export const NO_TASKS = "На встрече не обсуждали задачи.";

export function toExportData(
  result: MeetingResult,
  source: string,
  removed: Removed = NOTHING_REMOVED,
): ExportData {
  // Порядок людей считаем по всем задачам, чтобы он не менялся, когда часть задач убрали.
  const tasks = groupByPerson(result.tasks.map((task, index) => ({ ...task, index })))
    .flatMap(({ items }) => items)
    .filter(({ index }) => !removed.tasks.has(index))
    .map(({ title, assignee, deadline, quote }) => ({
      title,
      assignee,
      deadline,
      quote: quote && source.slice(quote.start, quote.end),
    }));
  const allTasksRemoved = result.tasks.length > 0 && tasks.length === 0;

  return {
    ...(!removed.summary && { summary: result.summary }),
    ...(!allTasksRemoved && { tasks }),
  };
}

/** Простой текст, в том числе для кнопки «Скопировать»: одинаково вставляется в любой чат. */
export function toText({ summary, tasks }: ExportData): string {
  const sections: string[] = [];

  if (summary !== undefined) sections.push(`Резюме встречи\n${summary}`);
  if (tasks) {
    sections.push(tasks.length ? "Задачи" : `Задачи\n${NO_TASKS}`);
    for (const { name, items } of groupByPerson(tasks)) {
      const lines = items.map(({ title, deadline }) => `• ${title}${due(deadline)}`);
      sections.push([name, ...lines].join("\n"));
    }
  }
  return sections.join("\n\n");
}

export function toMarkdown({ summary, tasks }: ExportData): string {
  const sections: string[] = [];

  if (summary !== undefined) sections.push(`## Резюме встречи\n\n${escapeMarkdown(summary)}`);
  if (tasks) {
    sections.push(tasks.length ? "## Задачи" : `## Задачи\n\n${NO_TASKS}`);
    for (const { name, items } of groupByPerson(tasks)) {
      const lines = items.map(({ title, deadline }) => `- [ ] ${escapeMarkdown(title + due(deadline))}`);
      sections.push(`### ${escapeMarkdown(name)}\n\n${lines.join("\n")}`);
    }
  }
  return `${sections.join("\n\n")}\n`;
}

function due(deadline: string | null): string {
  return deadline ? ` (срок: ${deadline})` : "";
}

function escapeMarkdown(text: string): string {
  return text.replace(/[\\`*_[\]<>|~$]|^#/gm, "\\$&");
}

export function toJson(data: ExportData): string {
  return JSON.stringify(data, null, 2);
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
