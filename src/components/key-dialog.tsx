"use client";

import type { FormEvent, MouseEvent, Ref } from "react";
import { Button } from "./button";
import { DIALOG, FIELD } from "./dialog-styles";

type Props = {
  ref: Ref<HTMLDialogElement>;
  apiKey: string;
  onChange: (apiKey: string) => unknown;
};

export function KeyDialog({ ref, apiKey, onChange }: Props) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    form.closest("dialog")?.close();
    onChange(String(new FormData(form).get("apiKey")).trim());
  }

  function remove(event: MouseEvent<HTMLButtonElement>) {
    event.currentTarget.closest("dialog")?.close();
    onChange("");
  }

  return (
    <dialog ref={ref} aria-labelledby="key-title" className={`${DIALOG} w-[min(32rem,calc(100vw-2rem))]`}>
      <h2 id="key-title" className="text-xl font-semibold">
        Свой ключ DeepSeek
      </h2>
      <p className="mt-3 text-ink-soft">
        С ним встречи обрабатываются за счёт вашего баланса. Без него работает ключ сайта, если он
        настроен.
      </p>

      {/* key сбрасывает поле, когда ключ сохранили или убрали. */}
      <form key={apiKey} id="key-form" onSubmit={save} className="mt-4">
        <label className="block">
          Ключ
          <input
            name="apiKey"
            type="password"
            required
            defaultValue={apiKey}
            autoComplete="off"
            spellCheck={false}
            aria-describedby="key-hint"
            className={FIELD}
          />
        </label>
        <p id="key-hint" className="mt-3 text-sm text-ink-soft">
          Создайте ключ на странице{" "}
          <a
            href="https://platform.deepseek.com/api_keys"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            API keys
          </a>
          . Он сохранится в этом браузере, пока вы его не уберёте. Сервер передаёт ключ в DeepSeek
          вместе с текстом встречи и не сохраняет.
        </p>
      </form>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="primary" type="submit" form="key-form">
          Сохранить
        </Button>
        {apiKey && <Button onClick={remove}>Убрать ключ</Button>}
        {/* Закрывает диалог средствами браузера, без своего кода. */}
        <form method="dialog">
          <Button type="submit">Отмена</Button>
        </form>
      </div>
    </dialog>
  );
}
