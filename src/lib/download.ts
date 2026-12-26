import { type ExportData, toJson, toMarkdown, toText } from "./export-text";

type Format = {
  label: string;
  extension: string;
  create: (data: ExportData) => Blob | Promise<Blob>;
};

// Файлы создаются в браузере, на сервер итоги не отправляются. Библиотеки PDF и Word
// тяжёлые, поэтому загружаются только при выборе этих форматов.
export const FORMATS: Format[] = [
  {
    label: "PDF",
    extension: "pdf",
    create: async (data) => (await import("./export-pdf")).toPdf(data),
  },
  {
    label: "Word",
    extension: "docx",
    create: async (data) => (await import("./export-docx")).toDocx(data),
  },
  {
    label: "Markdown",
    extension: "md",
    create: (data) => new Blob([toMarkdown(data)], { type: "text/markdown;charset=utf-8" }),
  },
  {
    label: "Текст",
    extension: "txt",
    create: (data) => new Blob([toText(data)], { type: "text/plain;charset=utf-8" }),
  },
  {
    label: "JSON",
    extension: "json",
    create: (data) => new Blob([toJson(data)], { type: "application/json" }),
  },
];

export async function download(format: Format, data: ExportData): Promise<void> {
  const url = URL.createObjectURL(await format.create(data));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${exportTitle()}.${format.extension}`;
  link.click();
  // Браузер начинает читать файл после клика, поэтому адрес освобождаем не сразу.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Название файла или страницы с сегодняшней датой по часам пользователя. */
export function exportTitle(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `Итоги встречи ${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
