import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST as postSummary } from "@/app/api/v1/summaries/route";
import { POST as postMcp } from "@/app/mcp/route";

const limit = vi.fn(async () => ({ success: true }));
vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: () => ({ env: { RATE_LIMITER: { limit } } }),
}));

const TEXT = "Аня подготовит макет.";
const EXPECTED = {
  summary: "Аня готовит макет.",
  tasks: [{ title: "подготовить макет", assignee: "Аня", deadline: null, quote: TEXT }],
};

beforeEach(() => {
  vi.stubEnv("LLM_API_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({ choices: [{ message: { content: JSON.stringify(EXPECTED) } }] }),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const callApi = (body: unknown) =>
  postSummary(
    new Request("http://localhost/api/v1/summaries", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );

/** Настоящий MCP-клиент, который вместо сети вызывает наш обработчик. */
async function connect() {
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
      fetch: async (url, init) => postMcp(new Request(url, init)),
    }),
  );
  return client;
}

it("API возвращает цитаты текстом", async () => {
  const response = await callApi({ text: TEXT });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(EXPECTED);
});

it("API объясняет ошибку словами", async () => {
  const response = await callApi({ text: "" });
  expect(response.status).toBe(400);
  expect((await response.json()).error).toMatchObject({
    code: "empty_text",
    message: expect.stringContaining("Введите текст"),
  });
});

it("MCP отдаёт один инструмент и выполняет его", async () => {
  const client = await connect();
  const { tools } = await client.listTools();
  expect(tools.map(({ name }) => name)).toEqual(["summarize_meeting"]);

  const result = await client.callTool({ name: "summarize_meeting", arguments: { text: TEXT } });
  expect(result.structuredContent).toEqual(EXPECTED);
});

it("MCP сообщает о лимите как об ошибке инструмента", async () => {
  const client = await connect();
  limit.mockResolvedValueOnce({ success: false });
  const result = await client.callTool({ name: "summarize_meeting", arguments: { text: TEXT } });
  expect(result.isError).toBe(true);
  expect(JSON.stringify(result.content)).toContain("Слишком много запросов");
});
