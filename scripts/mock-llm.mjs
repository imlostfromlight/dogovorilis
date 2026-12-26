// Подставная модель для разработки без ключа: отдельный локальный сервер с тем же
// протоколом, что у DeepSeek. В самом приложении тестовых ответов нет, поэтому
// в опубликованной версии они появиться не могут.
//
// Знает ответы только на встречи из tests/fixtures/answers.json, на остальные честно говорит об этом.
// Ошибки включаются словом в тексте встречи: #503, #402, #медленно, #мусор.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_PORT ?? 4010);
const DELAY_MS = Number(process.env.MOCK_DELAY_MS ?? 1500);
const fixtures = JSON.parse(
  readFileSync(new URL("../tests/fixtures/answers.json", import.meta.url), "utf8"),
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

createServer(async (request, response) => {
  let body = "";
  for await (const chunk of request) body += chunk;

  const send = (status, data) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(data));
  };
  const reply = (content) =>
    send(200, { choices: [{ finish_reason: "stop", message: { role: "assistant", content } }] });

  if (request.method !== "POST" || request.url !== "/chat/completions") return send(404, {});
  const text = JSON.parse(body).messages.at(-1).content;

  await sleep(text.includes("#медленно") ? 120_000 : DELAY_MS);
  if (text.includes("#503")) return send(503, { error: "overloaded" });
  if (text.includes("#402")) return send(402, { error: "insufficient balance" });
  if (text.includes("#мусор")) return reply("Конечно! Вот итоги встречи:");

  const fixture = fixtures.find(({ match }) => text.includes(match));
  if (!fixture) {
    const summary =
      "[Тестовый ответ, модель не вызывалась] Подставная модель знает только примеры. " +
      "Чтобы обработать этот текст, добавьте ключ DeepSeek: кнопка «Свой ключ» вверху.";
    return reply(JSON.stringify({ summary, tasks: [] }));
  }
  reply(
    JSON.stringify({
      ...fixture.answer,
      summary: `[Тестовый ответ, модель не вызывалась] ${fixture.answer.summary}`,
    }),
  );
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Подставная модель: http://localhost:${PORT}`);
});
