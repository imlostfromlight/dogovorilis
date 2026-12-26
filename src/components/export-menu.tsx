"use client";

import { useEffect, useRef, useState } from "react";
import { download, FORMATS } from "@/lib/download";
import type { ExportData } from "@/lib/export-text";
import { Button } from "./button";
import { NotionDialog } from "./notion-dialog";

const LABELS = {
  idle: "Экспорт",
  creating: "Готовим файл…",
  failed: "Не удалось, повторите",
};

export function ExportMenu({ data }: { data: ExportData }) {
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<keyof typeof LABELS>("idle");
  const notionRef = useRef<HTMLDialogElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Меню закрывается, как обычно: по клику мимо, по Escape или когда фокус ушёл дальше.
  useEffect(() => {
    if (!isOpen) return;

    function closeOutside(event: Event) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    }

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  async function choose(format: (typeof FORMATS)[number]) {
    setIsOpen(false);
    buttonRef.current?.focus();
    setStatus("creating");
    try {
      await download(format, data);
      setStatus("idle");
    } catch (error) {
      console.error("Не удалось создать файл", error);
      setStatus("failed");
    }
  }

  return (
    <div ref={rootRef} className="sm:relative">
      <Button
        ref={buttonRef}
        aria-expanded={isOpen}
        aria-controls="export-formats"
        onClick={() => status !== "creating" && setIsOpen(!isOpen)}
      >
        <span aria-live="polite">{LABELS[status]}</span>
      </Button>
      <ul
        id="export-formats"
        hidden={!isOpen}
        className="absolute top-full left-0 z-10 mt-1 w-52 rounded-md border border-rule bg-sheet py-1 shadow-lg sm:right-0 sm:left-auto"
      >
        {FORMATS.map((format) => (
          <li key={format.extension}>
            <button
              type="button"
              onClick={() => choose(format)}
              className="flex min-h-11 w-full items-center justify-between px-4 text-left -outline-offset-2 hover:bg-desk"
            >
              {format.label}
              <span className="text-sm text-ink-soft">.{format.extension}</span>
            </button>
          </li>
        ))}
        <li className="mt-1 border-t border-rule pt-1">
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              notionRef.current?.showModal();
            }}
            className="min-h-11 w-full px-4 text-left -outline-offset-2 hover:bg-desk"
          >
            Отправить в Notion
          </button>
        </li>
      </ul>
      <NotionDialog ref={notionRef} data={data} />
    </div>
  );
}
