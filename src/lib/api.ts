import type { ExportData } from "./export-text";
import { type ErrorCode, isErrorCode, type MeetingResult } from "./meeting";

export type ApiResponse<Data> = { ok: true; data: Data } | { ok: false; error: ErrorCode };

/** Пустой apiKey значит, что нужен ключ сервера. */
export function requestSummary(text: string, apiKey: string): Promise<ApiResponse<MeetingResult>> {
  return post("/api/summarize", { text, apiKey: apiKey || undefined });
}

export function sendToNotion(body: {
  token: string;
  parentUrl: string;
  title: string;
  data: ExportData;
}): Promise<ApiResponse<{ url: string }>> {
  return post("/api/notion", body);
}

/** Запрос к нашему серверу. Не бросает исключений: любой сбой превращается в код ошибки. */
async function post<Data>(url: string, body: unknown): Promise<ApiResponse<Data>> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, error: "network" };
  }

  const data = await response.json().catch(() => null);
  if (response.ok && data) return { ok: true, data };

  // Не наш формат ответа бывает, если запрос оборвала сама платформа.
  const fallback = response.status === 504 ? "timeout" : "internal";
  return { ok: false, error: isErrorCode(data?.error) ? data.error : fallback };
}
