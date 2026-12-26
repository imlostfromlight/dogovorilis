import type { KeyboardEvent, Ref } from "react";
import { EXAMPLES } from "@/lib/examples";
import { ERROR_MESSAGES, type ErrorCode, MAX_TEXT_LENGTH } from "@/lib/meeting";
import { Button } from "./button";

type Props = {
  ref: Ref<HTMLTextAreaElement>;
  text: string;
  error: ErrorCode | null;
  isLoading: boolean;
  onChange: (text: string) => void;
  onSubmit: () => void;
};

export function TextEditor({ ref, text, error, isLoading, onChange, onSubmit }: Props) {
  function submitOnShortcut(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) onSubmit();
  }

  return (
    <section aria-label="Текст встречи" className="flex min-h-0 flex-col bg-sheet">
      <label htmlFor="meeting-text" className="px-5 pt-6 text-lg font-semibold sm:px-8">
        Текст встречи
      </label>
      <textarea
        ref={ref}
        id="meeting-text"
        value={text}
        readOnly={isLoading}
        aria-invalid={error !== null}
        aria-describedby={error ? "meeting-text-error" : undefined}
        placeholder="Вставьте расшифровку разговора или заметки"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={submitOnShortcut}
        className="pane min-h-72 flex-1 resize-none px-5 py-3 text-[17px] leading-relaxed outline-none placeholder:text-ink-soft read-only:opacity-60 sm:px-8"
      />

      {text === "" && (
        <div className="flex flex-wrap items-center gap-2 px-5 pb-4 sm:px-8">
          <span className="mr-1 text-ink-soft">Нет текста под рукой?</span>
          {EXAMPLES.map((example) => (
            <button
              key={example.label}
              type="button"
              onClick={() => onChange(example.text)}
              className="min-h-11 rounded-md bg-desk px-4 hover:bg-rule"
            >
              {example.label}
            </button>
          ))}
        </div>
      )}

      <div className="border-t border-rule px-5 py-4 sm:px-8">
        {error && (
          <p id="meeting-text-error" role="alert" className="mb-3 font-medium text-danger">
            {ERROR_MESSAGES[error]}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Button variant="primary" onClick={onSubmit} disabled={isLoading}>
            {isLoading ? "Обрабатываем…" : "Получить итоги"}
          </Button>
          <span className="hidden text-sm text-ink-soft sm:inline">Ctrl или ⌘ + Enter</span>
          {text !== "" && (
            <span
              className={`ml-auto text-sm tabular-nums ${text.length > MAX_TEXT_LENGTH ? "text-danger" : "text-ink-soft"}`}
            >
              {text.length.toLocaleString("ru-RU")} из {MAX_TEXT_LENGTH.toLocaleString("ru-RU")}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
