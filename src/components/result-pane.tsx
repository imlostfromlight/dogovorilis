import type { Ref } from "react";
import type { Removed } from "@/lib/export-text";
import { ERROR_MESSAGES, type ErrorCode, type MeetingResult } from "@/lib/meeting";
import { Button } from "./button";
import { LoadingState } from "./loading-state";
import { Result } from "./result";
import { SectionTitle } from "./section-title";

export type ResultState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; code: ErrorCode }
  | { status: "done"; result: MeetingResult };

type Props = {
  ref: Ref<HTMLElement>;
  state: ResultState;
  /** Текст, по которому получены итоги: из него берём цитаты. */
  source: string;
  isStale: boolean;
  removed: Removed;
  onChangeRemoved: (removed: Removed) => void;
  activeTask: number | null;
  onSelectTask: (index: number) => void;
  onRetry: () => void;
  onChangeKey: () => void;
};

const STATUS_FOR_SCREEN_READER = {
  idle: "",
  loading: "Обрабатываем текст встречи",
  error: "",
  done: "Итоги встречи готовы",
};

export function ResultPane({ ref, state, onRetry, onChangeKey, ...props }: Props) {
  return (
    <section
      ref={ref}
      aria-label="Итоги встречи"
      aria-busy={state.status === "loading"}
      className="pane relative border-t border-rule bg-desk px-5 py-6 sm:px-8 lg:overflow-y-auto lg:border-t-0 lg:border-l"
    >
      <p role="status" className="sr-only">
        {STATUS_FOR_SCREEN_READER[state.status]}
      </p>
      <div className="mx-auto max-w-2xl lg:mx-0">
        {state.status === "idle" && <IdleState />}
        {state.status === "loading" && <LoadingState />}
        {state.status === "error" && (
          <ErrorState code={state.code} onRetry={onRetry} onChangeKey={onChangeKey} />
        )}
        {state.status === "done" && <Result result={state.result} {...props} />}
      </div>
    </section>
  );
}

function IdleState() {
  return (
    <>
      <SectionTitle>Здесь появятся итоги</SectionTitle>
      <p className="mt-2 text-ink-soft">
        Краткое резюме и список задач. Каждую задачу можно будет проверить:
        приложение покажет, где о ней говорили.
      </p>
      <figure className="mt-8">
        <figcaption className="mb-3 text-sm text-ink-soft">Например, из такого текста</figcaption>
        <p className="rounded-md bg-sheet p-5 text-[17px] leading-relaxed">
          Договорились выпустить первую версию в пятницу.{" "}
          <mark className="bg-marker px-0.5 text-black">Аня подготовит макет</mark>, Борис проверит
          форму.
        </p>
        <div className="ml-8 h-7 w-0.5 bg-marker" aria-hidden />
        <div className="rounded-md bg-sheet p-5">
          <p className="text-[17px] font-medium">Подготовить макет</p>
          <p className="mt-1">
            Аня <span className="ml-3 text-ink-soft">Срок не назван</span>
          </p>
        </div>
        <p className="mt-3 text-ink-soft">
          Пятница относится к выпуску версии, поэтому срока у задачи нет.
        </p>
      </figure>
    </>
  );
}

type ErrorProps = { code: ErrorCode; onRetry: () => void; onChangeKey: () => void };

function ErrorState({ code, onRetry, onChangeKey }: ErrorProps) {
  const isKeyProblem = code.startsWith("key_");
  return (
    <div role="alert">
      <SectionTitle>Не получилось обработать текст</SectionTitle>
      <p className="mt-2">{ERROR_MESSAGES[code]}</p>
      <p className="mt-1 text-ink-soft">Ваш текст на месте, вставлять его заново не нужно.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        {isKeyProblem && (
          <Button variant="primary" onClick={onChangeKey}>
            Указать ключ
          </Button>
        )}
        <Button variant={isKeyProblem ? "secondary" : "primary"} onClick={onRetry}>
          Повторить
        </Button>
      </div>
    </div>
  );
}
