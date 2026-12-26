"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "./button";

const subscribe = () => () => {};

/** Команда или адрес с кнопкой копирования. Вместо {origin} подставляется адрес сайта. */
export function CodeBlock({ code }: { code: string }) {
  const origin = useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => "https://адрес-сайта",
  );
  const [label, setLabel] = useState("Скопировать");
  const text = code.replaceAll("{origin}", origin);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setLabel("Скопировано");
    } catch {
      setLabel("Не удалось");
    }
    setTimeout(() => setLabel("Скопировать"), 2500);
  }

  return (
    <div className="mt-3 flex flex-wrap items-start gap-3 rounded-md bg-desk p-3">
      <pre className="min-w-0 flex-1 basis-60 overflow-x-auto py-2.5 font-mono text-sm">{text}</pre>
      <Button onClick={copy}>
        <span aria-live="polite">{label}</span>
      </Button>
    </div>
  );
}
