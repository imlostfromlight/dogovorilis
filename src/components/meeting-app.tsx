"use client";

import { useEffect, useRef, useState } from "react";
import { requestSummary } from "@/lib/api";
import { keyStore, sidebarHiddenStore } from "@/lib/browser-store";
import { NOTHING_REMOVED, type Removed } from "@/lib/export-text";
import { addToHistory, type HistoryEntry, useHistory } from "@/lib/history";
import { type ErrorCode, MAX_TEXT_LENGTH, type MeetingResult } from "@/lib/meeting";
import { Button } from "./button";
import { ConnectDialog } from "./connect-dialog";
import { HistoryList, type HistoryProps } from "./history-list";
import { KeyDialog } from "./key-dialog";
import { ResultPane, type ResultState } from "./result-pane";
import { HeaderButton, SiteHeader } from "./site-header";
import { TextEditor } from "./text-editor";
import { TextReader } from "./text-reader";

/** Выбранная задача и сторона, к которой нужно прокрутить: к цитате или к самой задаче. */
type Selection = { index: number; scrollTo: "quote" | "task" };

export function MeetingApp() {
  const [text, setText] = useState("");
  const [fieldError, setFieldError] = useState<ErrorCode | null>(null);
  const [state, setState] = useState<ResultState>({ status: "idle" });
  // Текст, по которому получен результат. Если его изменили, цитаты уже не совпадут.
  const [source, setSource] = useState("");
  const [isReading, setIsReading] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);

  const [removed, setRemoved] = useState<Removed>(NOTHING_REMOVED);

  const apiKey = keyStore.useValue();
  const history = useHistory();
  const isSidebarHidden = sidebarHiddenStore.useValue() !== "";
  // Запись истории, которая сейчас на экране.
  const [activeId, setActiveId] = useState<number | null>(null);
  // Необработанный текст, который отложили, чтобы посмотреть прежние итоги.
  const [draft, setDraft] = useState("");

  const keyDialogRef = useRef<HTMLDialogElement>(null);
  const historyDrawerRef = useRef<HTMLDialogElement>(null);
  const connectDialogRef = useRef<HTMLDialogElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLElement>(null);

  const result: MeetingResult | null = state.status === "done" ? state.result : null;
  const isLoading = state.status === "loading";
  const isStale = result !== null && text !== source;

  useEffect(() => {
    if (!selection) return;
    document
      .getElementById(`${selection.scrollTo}-${selection.index}`)
      ?.scrollIntoView({ block: "center" });
  }, [selection]);

  // На телефоне итоги ниже текста: прокручиваем к ним, когда началась работа и когда есть ответ.
  useEffect(() => {
    if (state.status !== "idle") resultRef.current?.scrollIntoView({ block: "start" });
  }, [state.status]);

  async function submit() {
    if (isLoading) return;

    const problem =
      text.trim() === "" ? "empty_text" : text.length > MAX_TEXT_LENGTH ? "text_too_long" : null;
    setFieldError(problem);
    if (problem) {
      editorRef.current?.focus();
      return;
    }

    setState({ status: "loading" });
    setSelection(null);

    const response = await requestSummary(text, apiKey);
    if (response.ok) {
      const entry = { createdAt: Date.now(), text, result: response.data };
      showEntry(entry);
      addToHistory(entry);
    } else {
      setState({ status: "error", code: response.error });
    }
  }

  function showEntry(entry: HistoryEntry) {
    setText(entry.text);
    setSource(entry.text);
    setState({ status: "done", result: entry.result });
    setActiveId(entry.createdAt);
    setRemoved(NOTHING_REMOVED);
    setSelection(null);
    setFieldError(null);
    setIsReading(true);
  }

  function openFromHistory(entry: HistoryEntry) {
    historyDrawerRef.current?.close();
    if (!result) setDraft(text);
    showEntry(entry);
  }

  function changeText(value: string) {
    setText(value);
    setFieldError(null);
  }

  function startOver() {
    historyDrawerRef.current?.close();
    // Новая встреча уже на экране: её текст не трогаем.
    if (!result) return;
    changeText(draft);
    setDraft("");
    setActiveId(null);
    setState({ status: "idle" });
    setSelection(null);
    setIsReading(false);
  }

  function selectTask(index: number) {
    setIsReading(true);
    setSelection({ index, scrollTo: "quote" });
  }

  function toggleHistory() {
    // Ширина та же, что у класса xl: на узком экране панель выдвигается поверх страницы.
    if (window.matchMedia("(min-width: 80rem)").matches) {
      sidebarHiddenStore.write(isSidebarHidden ? "" : "1");
    } else {
      historyDrawerRef.current?.showModal();
    }
  }

  const historyProps: HistoryProps = {
    entries: history,
    activeId,
    isDisabled: isLoading,
    onOpen: openFromHistory,
    onNew: startOver,
  };

  function openKeyDialog() {
    keyDialogRef.current?.showModal();
  }

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <SiteHeader onToggleHistory={toggleHistory}>
        <HeaderButton onClick={openKeyDialog}>
          {apiKey ? "Ваш ключ добавлен" : "Свой ключ"}
        </HeaderButton>
        <HeaderButton onClick={() => connectDialogRef.current?.showModal()}>
          Подключить к ИИ
        </HeaderButton>
      </SiteHeader>
      <KeyDialog ref={keyDialogRef} apiKey={apiKey} onChange={keyStore.write} />
      <dialog
        ref={historyDrawerRef}
        aria-label="История"
        className="m-0 h-dvh max-h-none w-[min(20rem,calc(100vw-3rem))] flex-col bg-desk p-5 text-ink backdrop:bg-black/50 open:flex"
      >
        <form method="dialog" className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">История</h2>
          <Button type="submit">Закрыть</Button>
        </form>
        <HistoryList {...historyProps} />
      </dialog>
      <ConnectDialog ref={connectDialogRef} />
      <h1 className="sr-only">Договорились: итоги встречи из текста</h1>

      <div className="flex flex-1 lg:min-h-0">
        {!isSidebarHidden && (
          <aside
            aria-label="История"
            className="hidden w-68 shrink-0 flex-col border-r border-rule bg-desk p-5 xl:flex"
          >
            <HistoryList {...historyProps} />
          </aside>
        )}
        <main className="grid min-w-0 flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-2">
          {isReading && result && !isStale ? (
            <TextReader
              text={text}
              tasks={result.tasks}
              removedTasks={removed.tasks}
              activeTask={selection?.index ?? null}
              onSelectTask={(index) => setSelection({ index, scrollTo: "task" })}
              onEdit={() => setIsReading(false)}
              onStartOver={startOver}
            />
          ) : (
            <TextEditor
              ref={editorRef}
              text={text}
              error={fieldError}
              isLoading={isLoading}
              onChange={changeText}
              onSubmit={submit}
            />
          )}
          <ResultPane
            ref={resultRef}
            state={state}
            source={source}
            isStale={isStale}
            removed={removed}
            onChangeRemoved={setRemoved}
            activeTask={selection?.index ?? null}
            onSelectTask={selectTask}
            onRetry={submit}
            onChangeKey={openKeyDialog}
          />
        </main>
      </div>
    </div>
  );
}
