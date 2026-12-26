import { describe, expect, it } from "vitest";
import { type ExportData, toExportData, toJson, toMarkdown, toText } from "@/lib/export-text";
import { groupByPerson } from "@/lib/people";

const data: ExportData = {
  summary: "Готовим релиз.",
  tasks: [
    {
      title: "проверить *форму*",
      assignee: "Борис",
      deadline: "до среды",
      quote: "Борис проверит форму до среды",
    },
    { title: "обновить тексты", assignee: null, deadline: null, quote: null },
  ],
};
const empty: ExportData = { summary: "Обсудили конференцию.", tasks: [] };

it("заменяет индексы цитат на их текст", () => {
  const result = {
    summary: "",
    tasks: [
      { title: "a", assignee: null, deadline: null, quote: { start: 7, end: 11 } },
      { title: "b", assignee: null, deadline: null, quote: null },
    ],
  };
  expect(toExportData(result, "Итак: «Беру» отчёт").tasks?.map(({ quote }) => quote)).toEqual([
    "Беру",
    null,
  ]);
});

describe("убранные блоки", () => {
  const task = { title: "a", assignee: null, deadline: null, quote: null };
  const result = { summary: "Итог", tasks: [task, { ...task, title: "b" }] };

  it("не попадают в экспорт", () => {
    const exported = toExportData(result, "", { summary: true, tasks: new Set([0]) });
    expect(exported).toEqual({ tasks: [{ ...task, title: "b" }] });
    expect(toText(exported)).toBe("Задачи\n\nОтветственный не назван\n• b");
  });

  it("не меняют порядок людей", () => {
    const tasks = ["Аня", "Борис", "Аня"].map((assignee) => ({ ...task, assignee }));
    const exported = toExportData({ summary: "", tasks }, "", {
      summary: true,
      tasks: new Set([0]),
    });
    expect(exported.tasks?.map(({ assignee }) => assignee)).toEqual(["Аня", "Борис"]);
  });

  it("не выдают убранные задачи за встречу без задач", () => {
    const exported = toExportData(result, "", { summary: false, tasks: new Set([0, 1]) });
    expect(exported).toEqual({ summary: "Итог" });
    expect(toMarkdown(exported)).toBe("## Резюме встречи\n\nИтог\n");
  });
});

describe("текст", () => {
  it("собирает задачи по людям и не выдумывает срок", () => {
    expect(toText(data)).toBe(
      "Резюме встречи\nГотовим релиз.\n\nЗадачи\n\nБорис\n• проверить *форму* (срок: до среды)\n\nОтветственный не назван\n• обновить тексты",
    );
  });

  it("прямо говорит, что задач не было", () => {
    expect(toText(empty)).toContain("На встрече не обсуждали задачи.");
    expect(toMarkdown(empty)).toContain("На встрече не обсуждали задачи.");
  });
});

it("в Markdown делает задачи чек-листом, экранирует разметку и не добавляет цитату", () => {
  expect(toMarkdown(data)).toBe(
    "## Резюме встречи\n\nГотовим релиз.\n\n## Задачи\n\n" +
      "### Борис\n\n- [ ] проверить \\*форму\\* (срок: до среды)\n\n" +
      "### Ответственный не назван\n\n- [ ] обновить тексты\n",
  );
});

it("в JSON сохраняет null там, где ничего не назвали", () => {
  expect(JSON.parse(toJson(data))).toEqual(data);
});

it("ставит людей в порядке упоминания, а задачи без ответственного — в конец", () => {
  const tasks = [null, "Борис", "Аня", "Борис"].map((assignee, id) => ({
    assignee,
    id,
    deadline: null,
  }));
  expect(groupByPerson(tasks).map(({ name, items }) => [name, items.map(({ id }) => id)])).toEqual([
    ["Борис", [1, 3]],
    ["Аня", [2]],
    ["Ответственный не назван", [0]],
  ]);
});

it("ставит задачи человека по срокам: с датой, с неясным сроком, без срока", () => {
  const task = (title: string, deadline: string | null, dueDate: string | null) => ({
    title,
    assignee: "Аня",
    deadline,
    dueDate,
    quote: null,
  });
  const tasks = [
    task("без срока", null, null),
    task("до релиза", "до релиза", null),
    task("в январе", "до 20 января", "2027-01-20"),
    task("скоро", "к пятнице", "2026-12-31"),
  ];
  const exported = toExportData({ summary: "", tasks }, "");
  expect(exported.tasks?.map(({ title }) => title)).toEqual([
    "скоро",
    "в январе",
    "до релиза",
    "без срока",
  ]);
  // Дата предположительная, поэтому наружу она не уходит.
  expect(exported.tasks?.[0]).not.toHaveProperty("dueDate");
});
