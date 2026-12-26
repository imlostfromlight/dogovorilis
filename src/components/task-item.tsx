import type { Task } from "@/lib/meeting";
import { RemoveButton } from "./remove-button";

type Props = {
  id: string;
  task: Task;
  quoteText: string | null;
  isActive: boolean;
  /** false, если текст изменили и место цитаты уже неизвестно. */
  canShowQuote: boolean;
  onShowQuote: () => void;
  onRemove: () => void;
};

export function TaskItem({ id, task, quoteText, isActive, canShowQuote, onShowQuote, onRemove }: Props) {
  return (
    <li id={id} className="border-t border-rule py-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[17px] font-medium wrap-anywhere first-letter:uppercase">{task.title}</p>
        <RemoveButton label={`Убрать задачу «${task.title}»`} onClick={onRemove} />
      </div>
      <p className={`mt-1 wrap-anywhere ${task.deadline ? "" : "text-ink-soft"}`}>
        {task.deadline ? `Срок: ${task.deadline}` : "Срок не назван"}
      </p>

      {quoteText ? (
        <button
          type="button"
          disabled={!canShowQuote}
          aria-pressed={isActive}
          onClick={onShowQuote}
          title="Показать в тексте"
          className="group mt-1 min-h-11 max-w-full py-2 text-left leading-relaxed"
        >
          <span className="sr-only">Показать в тексте: </span>
          <span
            className={`box-decoration-clone px-1 wrap-anywhere transition-colors ${
              isActive
                ? "bg-marker text-black"
                : "bg-marker-soft group-enabled:group-hover:bg-marker group-enabled:group-hover:text-black"
            }`}
          >
            «{quoteText}»
          </span>
        </button>
      ) : (
        <p className="mt-2 text-danger">
          Не нашли эту задачу в тексте дословно. Проверьте её вручную.
        </p>
      )}
    </li>
  );
}
