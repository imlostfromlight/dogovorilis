import { toExportData } from "@/lib/export-text";
import { ERROR_MESSAGES } from "@/lib/meeting";
import { readMeeting, reportError, STATUS } from "@/server/http";
import { checkRateLimit } from "@/server/rate-limit";
import { summarize } from "@/server/summarize";

// Без charset Windows PowerShell показывает кириллицу кракозябрами.
const HEADERS = { "Content-Type": "application/json; charset=utf-8" };

/** Открытый API для других программ: цитаты приходят текстом, ошибки — с пояснением. */
export async function POST(request: Request) {
  try {
    const { text, userKey } = await readMeeting(request);
    await checkRateLimit(request);
    return Response.json(toExportData(await summarize(text, userKey), text), { headers: HEADERS });
  } catch (error) {
    const code = reportError("api", error);
    return Response.json(
      { error: { code, message: ERROR_MESSAGES[code] } },
      { status: STATUS[code], headers: HEADERS },
    );
  }
}
