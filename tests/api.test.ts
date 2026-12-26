import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/summarize/route";
import { MAX_TEXT_LENGTH } from "@/lib/meeting";

const TEXT = "Договорились выпустить первую версию в пятницу. Аня подготовит макет.";
const GOOD_ANSWER = {
  summary: "Первую версию выпустят в пятницу.",
  tasks: [{ title: "подготовить макет", assignee: "Аня", deadline: "", quote: "Аня подготовит макет" }],
};

type RateLimit = CloudflareEnv["RATE_LIMITER"]["limit"];
const limit = vi.fn<RateLimit>(async () => ({ success: true }));
vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: () => ({ env: { RATE_LIMITER: { limit } } }),
}));

const fetchMock = vi.fn<typeof fetch>();

function modelSays(content: string) {
  fetchMock.mockResolvedValueOnce(Response.json({ choices: [{ message: { content } }] }));
}

async function send(body: unknown) {
  const response = await POST(
    new Request("http://localhost/api/summarize", {
      method: "POST",
      headers: { "cf-connecting-ip": "1.1.1.1" },
      body: JSON.stringify(body),
    }),
  );
  return { status: response.status, data: await response.json() };
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("LLM_API_KEY", "test-key");
  vi.stubEnv("LLM_BASE_URL", "");
  vi.stubEnv("LLM_MODEL", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("возвращает резюме и задачи, пустой срок превращает в null", async () => {
  modelSays(JSON.stringify(GOOD_ANSWER));
  const { status, data } = await send({ text: TEXT });

  expect(status).toBe(200);
  expect(data.tasks).toEqual([
    { title: "подготовить макет", assignee: "Аня", deadline: null, dueDate: null, quote: { start: 48, end: 68 } },
  ]);
});

it("даёт модели календарь и не ломается, если дата срока испорчена", async () => {
  const [task] = GOOD_ANSWER.tasks;
  const tasks = ["2026-12-29", "29 декабря"].map((dueDate) => ({ ...task, dueDate }));
  modelSays(JSON.stringify({ ...GOOD_ANSWER, tasks }));
  const { data } = await send({ text: TEXT });
  expect(data.tasks.map(({ dueDate }: { dueDate: string }) => dueDate)).toEqual(["2026-12-29", null]);

  const { messages } = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
  expect(messages[1].content).toContain(`Сегодня ${new Date().toISOString().slice(0, 10)}, `);
});

it("оставляет задачу без цитаты, если модель цитату выдумала", async () => {
  const task = { ...GOOD_ANSWER.tasks[0], quote: "Аня сделает всё сегодня" };
  modelSays(JSON.stringify({ ...GOOD_ANSWER, tasks: [task] }));
  expect((await send({ text: TEXT })).data.tasks[0].quote).toBeNull();
});

it.each([
  [{ text: " \n " }, 400, "empty_text"],
  [{ text: "a".repeat(MAX_TEXT_LENGTH + 1) }, 413, "text_too_long"],
  [{}, 400, "bad_request"],
  [null, 400, "bad_request"],
])("не обращается к модели, если запрос неверный (%#)", async (body, status, error) => {
  expect(await send(body)).toEqual({ status, data: { error } });
  expect(fetchMock).not.toHaveBeenCalled();
});

it("один раз повторяет запрос, если ответ модели не разобрать", async () => {
  modelSays("Конечно! Вот итоги:");
  modelSays(JSON.stringify(GOOD_ANSWER));
  expect((await send({ text: TEXT })).status).toBe(200);

  modelSays("   ");
  modelSays('{"summary": "Нет поля tasks"}');
  expect(await send({ text: TEXT })).toEqual({ status: 502, data: { error: "bad_answer" } });
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

it.each([
  [401, 500, "misconfigured"],
  [402, 500, "misconfigured"],
  [429, 503, "provider_unavailable"],
  [503, 503, "provider_unavailable"],
])("ошибку провайдера %i превращает в понятный код", async (providerStatus, status, error) => {
  fetchMock.mockResolvedValueOnce(new Response("{}", { status: providerStatus }));
  expect(await send({ text: TEXT })).toEqual({ status, data: { error } });
});

it("сообщает о таймауте", async () => {
  vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
  fetchMock.mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"));
  expect(await send({ text: TEXT })).toEqual({ status: 504, data: { error: "timeout" } });
});

it("без ключа просит указать свой, а не выдумывает ответ", async () => {
  vi.stubEnv("LLM_API_KEY", "");
  expect(await send({ text: TEXT })).toEqual({ status: 500, data: { error: "key_missing" } });
});

it("ключ пользователя отправляет только в DeepSeek, даже если сервер настроен иначе", async () => {
  vi.stubEnv("LLM_API_KEY", "");
  vi.stubEnv("LLM_BASE_URL", "http://localhost:4010");
  vi.stubEnv("LLM_MODEL", "другая-модель");
  modelSays(JSON.stringify(GOOD_ANSWER));
  expect((await send({ text: TEXT, apiKey: "sk-user" })).status).toBe(200);

  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe("https://api.deepseek.com/chat/completions");
  expect(init?.headers).toMatchObject({ Authorization: "Bearer sk-user" });
  expect(JSON.parse(String(init?.body)).model).toBe("deepseek-flash");
});

it.each([
  [401, "key_rejected"],
  [402, "key_no_balance"],
])("объясняет отказ %i по ключу пользователя и не пишет ключ в логи", async (status, error) => {
  fetchMock.mockResolvedValueOnce(new Response("bad key: sk-user", { status }));
  expect(await send({ text: TEXT, apiKey: "sk-user" })).toEqual({ status, data: { error } });
  expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("sk-user");
});

it.each(["ключ", "sk user", "sk\nuser", ""])("не отправляет испорченный ключ %j", async (apiKey) => {
  expect((await send({ text: TEXT, apiKey })).data).toEqual({ error: "key_rejected" });
  expect(fetchMock).not.toHaveBeenCalled();
});

it("не обращается к модели, если превышен лимит запросов", async () => {
  limit.mockResolvedValueOnce({ success: false });
  expect(await send({ text: TEXT })).toEqual({ status: 429, data: { error: "rate_limited" } });
  expect(limit).toHaveBeenLastCalledWith({ key: "1.1.1.1" });
  expect(fetchMock).not.toHaveBeenCalled();
});
