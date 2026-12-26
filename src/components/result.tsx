import { useRef } from "react";
import { NO_TASKS, NOTHING_REMOVED, type Removed, toExportData } from "@/lib/export-text";
import type { MeetingResult } from "@/lib/meeting";
import { groupByPerson } from "@/lib/people";
import { CopyButton } from "./copy-button";
import { ExportMenu } from "./export-menu";
import { PeopleFilter } from "./people-filter";
import { RemoveButton } from "./remove-button";
import { SectionTitle } from "./section-title";
import { TaskItem } from "./task-item";

type Props = {
  result: MeetingResult;
  source: string;
  isStale: boolean;
  removed: Removed;
  onChangeRemoved: (removed: Removed) => void;
  activeTask: number | null;
  onSelectTask: (index: number) => void;
};

export function Result(props: Props) {
  const { result, source, isStale, removed, onChangeRemoved, activeTask, onSelectTask } = props;
  const titleRef = useRef<HTMLHeadingElement>(null);

  const data = toExportData(result, source, removed);
  const isEmpty = data.summary === undefined && data.tasks === undefined;
  const removedCount = removed.tasks.size + Number(removed.summary);

  // index — номер задачи в ответе модели: по нему её убирают и находят в тексте.
  const people = groupByPerson(result.tasks.map((task, index) => ({ ...task, index })))
    .map(({ name, items }) => ({
      name,
      items: items.filter(({ index }) => !removed.tasks.has(index)),
    }))
    .filter(({ items }) => items.length > 0);

  function remove(next: Partial<Removed>) {
    onChangeRemoved({ ...removed, ...next });
    // Нажатая кнопка исчезает вместе с блоком: возвращаем фокус в начало итогов.
    titleRef.current?.focus({ preventScroll: true });
  }

  function removeTasks(indexes: number[]) {
    remove({ tasks: new Set([...removed.tasks, ...indexes]) });
  }

  return (
    <>
      {isStale && (
        <p className="mb-6 rounded-md bg-marker px-4 py-3 text-black">
          Вы изменили текст. Эти итоги относятся к прежней версии, запустите обработку ещё раз.
        </p>
      )}

      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <SectionTitle ref={titleRef} tabIndex={-1}>
          Итоги встречи
        </SectionTitle>
        {!isEmpty && (
          <div className="flex flex-wrap gap-2">
            <CopyButton data={data} />
            <ExportMenu data={data} />
          </div>
        )}
      </div>

      {removedCount > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-x-4">
          <span className="text-ink-soft">
            Убрано блоков: {removedCount}. В копию и файлы они не попадут.
          </span>
          <button
            type="button"
            onClick={() => remove(NOTHING_REMOVED)}
            className="min-h-11 font-medium underline underline-offset-4"
          >
            Вернуть все
          </button>
        </p>
      )}

      {!removed.summary && (
        <section className="mt-6" aria-labelledby="summary-title">
          <div className="flex items-start justify-between gap-3">
            <h3 id="summary-title" className="text-lg font-semibold">
              Резюме встречи
            </h3>
            <RemoveButton label="Убрать резюме" onClick={() => remove({ summary: true })} />
          </div>
          <p className="mt-2 text-[19px] leading-relaxed wrap-anywhere whitespace-pre-line">
            {result.summary}
          </p>
        </section>
      )}

      <section className="mt-8" aria-labelledby="tasks-title">
        <h3 id="tasks-title" className="text-lg font-semibold">
          Задачи
          {data.tasks && data.tasks.length > 0 && (
            <span className="ml-2 font-normal text-ink-soft">{data.tasks.length}</span>
          )}
        </h3>
        {result.tasks.length === 0 ? (
          <p className="mt-2">{NO_TASKS}</p>
        ) : (
          <>
            <PeopleFilter
              tasks={result.tasks}
              removed={removed.tasks}
              onChange={(tasks) => onChangeRemoved({ ...removed, tasks })}
            />
            {people.map(({ name, items }) => (
              <section key={name} aria-label={name} className="mt-4 rounded-md bg-sheet px-5 pt-4">
                <div className="flex items-start justify-between gap-3 pb-3">
                  <h4 className="text-[19px] font-semibold wrap-anywhere">{name}</h4>
                  <RemoveButton
                    label={`Убрать все задачи: ${name}`}
                    onClick={() => removeTasks(items.map(({ index }) => index))}
                  />
                </div>
                <ul>
                  {items.map(({ index, ...task }) => (
                    <TaskItem
                      key={index}
                      id={`task-${index}`}
                      task={task}
                      quoteText={task.quote && source.slice(task.quote.start, task.quote.end)}
                      isActive={index === activeTask}
                      canShowQuote={!isStale}
                      onShowQuote={() => onSelectTask(index)}
                      onRemove={() => removeTasks([index])}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </section>
    </>
  );
}
