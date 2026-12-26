import { z } from "zod";
import { AppError } from "@/server/app-error";
import { reportError, STATUS } from "@/server/http";
import { createNotionPage } from "@/server/notion";
import { checkRateLimit } from "@/server/rate-limit";

const nullableText = z.string().max(5_000).nullable();

const bodySchema = z.object({
  // Только печатные знаки ASCII: иначе ключ нельзя передать в заголовке.
  token: z.string().trim().regex(/^[\x21-\x7e]{1,500}$/),
  parentUrl: z.string().max(2_000),
  title: z.string().min(1).max(200),
  data: z.object({
    summary: z.string().max(20_000).optional(),
    tasks: z
      .array(
        z.object({
          title: z.string().max(5_000),
          assignee: nullableText,
          deadline: nullableText,
          quote: nullableText,
        }),
      )
      .max(500)
      .optional(),
  }),
});

/**
 * Посредник нужен, потому что Notion не принимает запросы прямо из браузера.
 * Ключ пользователя используется для одного запроса: мы его не храним и не пишем в логи.
 */
export async function POST(request: Request) {
  try {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) {
      const isToken = body.error.issues.some(({ path }) => path[0] === "token");
      throw new AppError(isToken ? "notion_token" : "bad_request");
    }
    await checkRateLimit(request);
    return Response.json({ url: await createNotionPage(body.data) });
  } catch (error) {
    const code = reportError("notion", error);
    return Response.json({ error: code }, { status: STATUS[code] });
  }
}
