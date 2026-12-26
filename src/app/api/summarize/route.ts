import { readMeeting, reportError, STATUS } from "@/server/http";
import { checkRateLimit } from "@/server/rate-limit";
import { summarize } from "@/server/summarize";

/** Для нашей страницы: цитаты приходят индексами, по ним она подсвечивает текст. */
export async function POST(request: Request) {
  try {
    const { text, userKey } = await readMeeting(request);
    await checkRateLimit(request);
    return Response.json(await summarize(text, userKey));
  } catch (error) {
    const code = reportError("summarize", error);
    return Response.json({ error: code }, { status: STATUS[code] });
  }
}
