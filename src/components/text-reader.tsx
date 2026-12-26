import type { Task } from "@/lib/meeting";
import { splitByQuotes } from "@/lib/quotes";
import { Button } from "./button";

type Props = {
  text: string;
  tasks: Task[];
  /** Цитаты убранных задач в тексте не выделяем. */
  removedTasks: ReadonlySet<number>;
  activeTask: number | null;
  onSelectTask: (index: number) => void;
  onEdit: () => void;
  onStartOver: () => void;
};

/** Текст встречи после обработки: только чтение, цитаты задач выделены маркером. */
export function TextReader({
  text,
  tasks,
  removedTasks,
  activeTask,
  onSelectTask,
  onEdit,
  onStartOver,
}: Props) {
  const shownTasks = tasks.map((task, index) =>
    removedTasks.has(index) ? { ...task, quote: null } : task,
  );

  return (
    <section aria-labelledby="reader-title" className="flex min-h-0 flex-col bg-sheet">
      <h2 id="reader-title" className="px-5 pt-6 text-lg font-semibold sm:px-8">
        Текст встречи
      </h2>
      <div
        tabIndex={0}
        role="region"
        aria-label="Текст встречи с выделенными цитатами"
        className="pane max-h-[60dvh] flex-1 overflow-y-auto px-5 py-3 text-[17px] leading-relaxed -outline-offset-2 wrap-anywhere whitespace-pre-wrap sm:px-8 lg:max-h-none"
      >
        {splitByQuotes(text, shownTasks).map(({ text: part, start, taskIndexes }) => {
          if (taskIndexes.length === 0) return <span key={start}>{part}</span>;

          const isActive = activeTask !== null && taskIndexes.includes(activeTask);
          // Клик здесь дублирует кнопку с цитатой у задачи: с клавиатуры доступна она.
          return (
            <mark
              key={start}
              onClick={() => onSelectTask(taskIndexes[0])}
              className={`cursor-pointer box-decoration-clone px-0.5 transition-colors ${
                isActive ? "bg-marker text-black" : "bg-marker-soft text-ink"
              }`}
            >
              {/* Якоря для прокрутки: по одному на задачу, чья цитата начинается здесь. */}
              {taskIndexes
                .filter((index) => tasks[index].quote?.start === start)
                .map((index) => (
                  <span key={index} id={`quote-${index}`} />
                ))}
              {part}
            </mark>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-3 border-t border-rule px-5 py-4 sm:px-8">
        <Button onClick={onEdit}>Изменить текст</Button>
        <Button onClick={onStartOver}>Новая встреча</Button>
      </div>
    </section>
  );
}
