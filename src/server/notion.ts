import { type ExportData, toMarkdown } from "@/lib/export-text";
import { AppError } from "./app-error";

type NotionPage = { token: string; parentUrl: string; title: string; data: ExportData };

/** Создаёт страницу с итогами внутри выбранной страницы Notion и возвращает её адрес. */
export async function createNotionPage({ token, parentUrl, title, data }: NotionPage) {
  let response: Response;
  try {
    response = await fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Notion-Version": "2026-03-11",
      },
      body: JSON.stringify({
        parent: { page_id: parsePageId(parentUrl) },
        // Первый заголовок Notion делает названием страницы.
        markdown: `# ${title}\n\n${toMarkdown(data)}`,
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("notion_unavailable", String(error));
  }

  if (!response.ok) {
    const details = `Notion ответил ${response.status}`;
    if (response.status === 401) throw new AppError("notion_token", details);
    if (response.status === 429 || response.status >= 500) {
      throw new AppError("notion_unavailable", details);
    }
    throw new AppError("notion_page", details);
  }

  const page: { url?: unknown } = await response.json();
  if (typeof page.url !== "string") throw new AppError("notion_unavailable", "Нет адреса страницы");
  return page.url;
}

/** В ссылке на страницу Notion её id — последние 32 шестнадцатеричных знака пути. */
export function parsePageId(url: string): string {
  const path = url.trim().split(/[?#]/)[0].replaceAll("-", "");
  const id = /[0-9a-f]{32}$/i.exec(path)?.[0];
  if (!id) throw new AppError("notion_page", "В ссылке нет id страницы");
  return id;
}
