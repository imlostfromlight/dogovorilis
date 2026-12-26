"use client";

import { useEffect, useState } from "react";
import { type ExportData, toText } from "@/lib/export-text";
import { Button } from "./button";

const LABELS = {
  idle: "Скопировать",
  copied: "Скопировано",
  failed: "Не удалось скопировать",
};

export function CopyButton({ data }: { data: ExportData }) {
  const [status, setStatus] = useState<keyof typeof LABELS>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(toText(data));
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <Button onClick={copy}>
      <span aria-live="polite">{LABELS[status]}</span>
    </Button>
  );
}
