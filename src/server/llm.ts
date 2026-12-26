import { AppError } from "./app-error";
import { buildUserMessage, SYSTEM_PROMPT } from "./prompt";

const DEEPSEEK = { baseUrl: "https://api.deepseek.com", model: "deepseek-flash" };

/**
 * Один запрос к модели через протокол chat/completions. Его поддерживают DeepSeek,
 * OpenRouter и другие, поэтому провайдер меняется переменными окружения.
 * Возвращает «сырой» текст ответа: проверяет его вызывающий код.
 */
export async function askModel(
  text: string,
  signal: AbortSignal,
  userKey?: string,
): Promise<string> {
  const { apiKey, baseUrl, model } = userKey
    ? // Ключ пользователя отправляем только в DeepSeek, какой бы адрес ни стоял в настройках.
      { apiKey: userKey, ...DEEPSEEK }
    : serverSettings();

  let response: Response;
  let body: string;
  try {
    response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildUserMessage(text) },
        ],
        response_format: { type: "json_object" },
        temperature: 0,
        max_tokens: 8000,
        // Параметр DeepSeek: без «размышлений» ответ приходит заметно быстрее.
        ...(baseUrl.startsWith(DEEPSEEK.baseUrl) && { thinking: { type: "disabled" } }),
      }),
      signal,
    });
    body = await response.text();
  } catch (error) {
    if (signal.aborted) throw new AppError("timeout");
    throw new AppError("provider_unavailable", String(error));
  }

  if (!response.ok) {
    // Тело ответа с чужим ключом в логи не пишем: провайдер повторяет в нём часть ключа.
    if (userKey && response.status === 401) throw new AppError("key_rejected");
    if (userKey && response.status === 402) throw new AppError("key_no_balance");

    // 429 и 5xx пройдут сами. Остальное (ключ, баланс, параметры) чинит разработчик.
    const temporary = response.status === 429 || response.status >= 500;
    throw new AppError(
      temporary ? "provider_unavailable" : "misconfigured",
      `Модель ответила ${response.status}: ${body.slice(0, 300)}`,
    );
  }

  return extractContent(body);
}

function serverSettings() {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) throw new AppError("key_missing");
  return {
    apiKey,
    baseUrl: (process.env.LLM_BASE_URL || DEEPSEEK.baseUrl).replace(/\/+$/, ""),
    model: process.env.LLM_MODEL || DEEPSEEK.model,
  };
}

function extractContent(body: string): string {
  let content: unknown;
  try {
    content = JSON.parse(body).choices[0].message.content;
  } catch {
    // Обрабатываем ниже вместе с пустым ответом.
  }
  if (typeof content !== "string" || content.trim() === "") {
    throw new AppError("bad_answer", "В ответе модели нет текста");
  }
  return content;
}
