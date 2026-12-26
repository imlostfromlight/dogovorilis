import type { Task } from "@/lib/meeting";
import { groupByPerson } from "@/lib/people";

type Props = {
  tasks: Task[];
  removed: ReadonlySet<number>;
  onChange: (removed: Set<number>) => void;
};

/** Кнопки с именами: одним нажатием убирают или возвращают все задачи человека. */
export function PeopleFilter({ tasks, removed, onChange }: Props) {
  const people = groupByPerson(tasks.map((task, index) => ({ ...task, index })));
  if (people.length < 2) return null;

  function toggle(indexes: number[], isShown: boolean) {
    const next = new Set(removed);
    for (const index of indexes) {
      if (isShown) next.add(index);
      else next.delete(index);
    }
    onChange(next);
  }

  return (
    <div role="group" aria-label="Чьи задачи оставить" className="mt-4 flex flex-wrap gap-2">
      {people.map(({ name, items }) => {
        const indexes = items.map(({ index }) => index);
        const shown = indexes.filter((index) => !removed.has(index)).length;
        return (
          <button
            key={name}
            type="button"
            aria-pressed={shown > 0}
            onClick={() => toggle(indexes, shown > 0)}
            className={`min-h-11 max-w-full rounded-full border px-4 wrap-anywhere transition-colors ${
              shown > 0
                ? "border-ink bg-sheet"
                : "border-rule text-ink-soft line-through hover:border-ink"
            }`}
          >
            {name} <span className="text-ink-soft">{shown}</span>
          </button>
        );
      })}
    </div>
  );
}
