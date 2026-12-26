// Ресурсы Cloudflare из wrangler.jsonc, доступные серверу.
interface CloudflareEnv {
  RATE_LIMITER: { limit(options: { key: string }): Promise<{ success: boolean }> };
}
