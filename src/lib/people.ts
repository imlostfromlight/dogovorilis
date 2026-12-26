export const NO_OWNER = "Ответственный не назван";

type Sortable = {
  assignee: string | null;
  deadline: string | null;
  /** Дата для сортировки, например "2026-12-29". Её может не быть. */
  dueDate?: string | null;
};

type Group<Item> = { name: string; items: Item[] };

/**
 * Собирает задачи по людям в порядке упоминания, внутри — по срокам.
 * Задачи без ответственного идут последней группой.
 */
export function groupByPerson<Item extends Sortable>(tasks: readonly Item[]): Group<Item>[] {
  const people = Map.groupBy(tasks.toSorted(byDeadline), (task) => task.assignee);

  return [...new Set(tasks.map((task) => task.assignee))]
    .sort((a, b) => Number(a === null) - Number(b === null))
    .map((name) => ({ name: name ?? NO_OWNER, items: people.get(name) ?? [] }));
}

function byDeadline(a: Sortable, b: Sortable): number {
  return rank(a) - rank(b) || (a.dueDate ?? "").localeCompare(b.dueDate ?? "");
}

/** Сначала сроки с понятной датой, затем вроде «до релиза», в конце задачи без срока. */
function rank({ deadline, dueDate }: Sortable): number {
  if (!deadline) return 2;
  return dueDate ? 0 : 1;
}
