import { useState } from "react";
import { clearHistory, type HistoryEntry, MAX_ENTRIES, removeFromHistory } from "@/lib/history";
import { Button } from "./button";
import { RemoveButton } from "./remove-button";

export type HistoryProps = {
  entries: HistoryEntry[];
  /** Открытая запись или null, если на экране новая встреча. */
  activeId: number | null;
  isDisabled: boolean;
  onOpen: (entry: HistoryEntry) => void;
  onNew: () => void;
};

const formatDate = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
}).format;

/** Содержимое панели истории: одно и то же на широком экране и на телефоне. */
export function HistoryList({ entries, activeId, isDisabled, onOpen, onNew }: HistoryProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  function clear() {
    if (isConfirming) clearHistory();
    setIsConfirming(!isConfirming);
  }

  return (
    <>
      <Button className="w-full shrink-0" onClick={onNew} disabled={isDisabled}>
        Новая встреча
      </Button>

      {entries.length === 0 ? (
        <p className="mt-5 text-sm text-ink-soft">
          Здесь появятся прежние итоги. Они хранятся только в этом браузере.
        </p>
      ) : (
        <>
          <ul className="pane relative -mx-2 mt-4 min-h-0 flex-1 overflow-y-auto">
            {entries.map((entry) => {
              const date = formatDate(entry.createdAt);
              const isActive = entry.createdAt === activeId;
              return (
                <li
                  key={entry.createdAt}
                  className={`flex items-center rounded-md pr-3 ${isActive ? "bg-rule" : "hover:bg-rule/50"}`}
                >
                  <button
                    type="button"
                    disabled={isDisabled}
                    aria-current={isActive || undefined}
                    onClick={() => onOpen(entry)}
                    className="min-w-0 flex-1 px-2 py-2 text-left text-sm"
                  >
                    <span className="line-clamp-2 wrap-anywhere">{entry.result.summary}</span>
                    <span className="mt-0.5 block text-ink-soft">{date}</span>
                  </button>
                  <RemoveButton
                    label={`Удалить из истории: ${date}`}
                    onClick={() => removeFromHistory(entry.createdAt)}
                  />
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-sm text-ink-soft">
            Последние {MAX_ENTRIES} встреч, только в этом браузере.
          </p>
          <button
            type="button"
            onClick={clear}
            onBlur={() => setIsConfirming(false)}
            className={`min-h-11 text-left text-sm underline underline-offset-4 ${isConfirming ? "font-medium text-danger" : ""}`}
          >
            {isConfirming ? "Нажмите ещё раз, чтобы удалить всё" : "Очистить историю"}
          </button>
        </>
      )}
    </>
  );
}
