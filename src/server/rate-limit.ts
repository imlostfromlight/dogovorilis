import { getCloudflareContext } from "@opennextjs/cloudflare";
import { AppError } from "./app-error";

/**
 * Ограничивает число запросов с одного IP, чтобы публичная ссылка не потратила баланс.
 * Счётчик ведёт Cloudflare, сам лимит задан в wrangler.jsonc. Он приблизительный и
 * отдельный для каждого дата-центра: это защита от злоупотребления, а не строгая квота.
 */
export async function checkRateLimit(request: Request): Promise<void> {
  const { env } = getCloudflareContext();
  // Этот заголовок ставит сам Cloudflare, подделать его в запросе нельзя.
  const key = request.headers.get("cf-connecting-ip") ?? "local";
  const { success } = await env.RATE_LIMITER.limit({ key });
  if (!success) throw new AppError("rate_limited");
}
