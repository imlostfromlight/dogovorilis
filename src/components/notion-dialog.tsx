"use client";

import { type FormEvent, type Ref, useState } from "react";
import { sendToNotion } from "@/lib/api";
import { exportTitle } from "@/lib/download";
import type { ExportData } from "@/lib/export-text";
import { ERROR_MESSAGES, type ErrorCode } from "@/lib/meeting";
import { Button } from "./button";
import { DIALOG, FIELD } from "./dialog-styles";

type Status =
  | { name: "idle" | "sending" }
  | { name: "error"; code: ErrorCode }
  | { name: "done"; url: string };

export function NotionDialog({ ref, data }: { ref: Ref<HTMLDialogElement>; data: ExportData }) {
  const [status, setStatus] = useState<Status>({ name: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.name === "sending") return;

    const form = new FormData(event.currentTarget);
    setStatus({ name: "sending" });
    const response = await sendToNotion({
      token: String(form.get("token")),
      parentUrl: String(form.get("parentUrl")),
      title: exportTitle(),
      data,
    });
    setStatus(
      response.ok
        ? { name: "done", url: response.data.url }
        : { name: "error", code: response.error },
    );
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="notion-title"
      onClose={() => setStatus({ name: "idle" })}
      className={`${DIALOG} w-[min(32rem,calc(100vw-2rem))]`}
    >
      <h2 id="notion-title" className="text-xl font-semibold">
        Отправить в Notion
      </h2>

      {status.name === "done" ? (
        <div role="status">
          <p className="mt-3">Страница с итогами создана.</p>
          <a
            href={status.url}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex min-h-11 items-center font-medium underline underline-offset-4"
          >
            Открыть в Notion
          </a>
        </div>
      ) : (
        <form id="notion-form" onSubmit={submit} className="mt-3 space-y-4">
          <p className="text-ink-soft">
            Итоги появятся новой страницей внутри той, которую вы укажете.
          </p>
          <label className="block">
            Ссылка на страницу Notion
            <input name="parentUrl" type="url" required autoComplete="off" className={FIELD} />
          </label>
          <label className="block">
            Ключ Notion
            <input
              name="token"
              type="password"
              required
              autoComplete="off"
              aria-describedby="notion-token-hint"
              className={FIELD}
            />
          </label>
          <p id="notion-token-hint" className="text-sm text-ink-soft">
            Создайте ключ на странице{" "}
            <a
              href="https://www.notion.so/developers/tokens"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              Personal access tokens
            </a>
            . Мы используем его один раз и не сохраняем.
          </p>
          {status.name === "error" && (
            <p role="alert" className="font-medium text-danger">
              {ERROR_MESSAGES[status.code]}
            </p>
          )}
        </form>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        {status.name !== "done" && (
          <Button variant="primary" type="submit" form="notion-form">
            {status.name === "sending" ? "Отправляем…" : "Отправить"}
          </Button>
        )}
        {/* Закрывает диалог средствами браузера, без своего кода. */}
        <form method="dialog">
          <Button type="submit">Закрыть</Button>
        </form>
      </div>
    </dialog>
  );
}
