import { type ErrorCode, MAX_TEXT_LENGTH } from "@/lib/meeting";
import { AppError } from "./app-error";

export const STATUS: Record<ErrorCode, number> = {
  empty_text: 400,
  bad_request: 400,
  notion_page: 400,
  notion_token: 401,
  key_rejected: 401,
  key_no_balance: 402,
  text_too_long: 413,
  rate_limited: 429,
  misconfigured: 500,
  key_missing: 500,
  internal: 500,
  bad_answer: 502,
  provider_unavailable: 503,
  notion_unavailable: 503,
  timeout: 504,
  network: 500, // возникает только на клиенте
};

/** Код для пользователя. Подробности остаются в логах, текста встречи и ключей там нет. */
export function reportError(where: string, error: unknown): ErrorCode {
  const code = error instanceof AppError ? error.code : "internal";
  console.error(`[${where}] ${code}:`, error instanceof AppError ? error.message : error);
  return code;
}

/** Достаёт из тела запроса текст встречи и, если есть, ключ пользователя. */
export async function readMeeting(request: Request): Promise<{ text: string; userKey?: string }> {
  const body = await request.json().catch(() => null);
  return { text: checkMeetingText(body?.text), userKey: checkUserKey(body?.apiKey) };
}

function checkUserKey(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") throw new AppError("bad_request");
  // Ключ уйдёт в HTTP-заголовок, а там допустима только латиница без пробелов.
  if (!/^[!-~]{1,200}$/.test(value)) throw new AppError("key_rejected");
  return value;
}

export function checkMeetingText(text: unknown): string {
  if (typeof text !== "string") throw new AppError("bad_request");
  if (text.trim() === "") throw new AppError("empty_text");
  if (text.length > MAX_TEXT_LENGTH) throw new AppError("text_too_long");
  return text;
}
