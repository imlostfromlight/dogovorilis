import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/notion/route";
import { parsePageId } from "@/server/notion";

vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: () => ({
    env: { RATE_LIMITER: { limit: async () => ({ success: true }) } },
  }),
}));

const ID = "0123456789abcdef0123456789abcdef";
const BODY = {
  token: "ntn_secret",
  parentUrl: `https://www.notion.so/team/Vstrechi-${ID}?pvs=4`,
  title: "Итоги встречи 2026-12-26",
  data: { summary: "Готовим релиз.", tasks: [] },
};
const fetchMock = vi.fn<typeof fetch>();

async function send(body: unknown) {
  const response = await POST(
    new Request("http://localhost/api/notion", { method: "POST", body: JSON.stringify(body) }),
  );
  return { status: response.status, data: await response.json() };
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("создаёт страницу внутри указанной", async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ url: "https://www.notion.so/new" }));
  expect(await send(BODY)).toEqual({ status: 200, data: { url: "https://www.notion.so/new" } });

  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe("https://api.notion.com/v1/pages");
  expect(init?.headers).toMatchObject({ Authorization: "Bearer ntn_secret" });
  const body = JSON.parse(String(init?.body));
  expect(body.parent).toEqual({ page_id: ID });
  expect(body.markdown).toMatch(/^# Итоги встречи 2026-12-26\n\n## Резюме встречи/);
});

it.each([
  [401, 401, "notion_token"],
  [404, 400, "notion_page"],
  [429, 503, "notion_unavailable"],
])("объясняет ошибку Notion %i и не пишет ключ в логи", async (notionStatus, status, error) => {
  fetchMock.mockResolvedValueOnce(new Response("{}", { status: notionStatus }));
  expect(await send(BODY)).toEqual({ status, data: { error } });
  expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("ntn_secret");
});

it("не обращается к Notion с неверными данными", async () => {
  expect((await send({ ...BODY, token: "ключ" })).data).toEqual({ error: "notion_token" });
  expect((await send({ ...BODY, parentUrl: "https://notion.so" })).data).toEqual({
    error: "notion_page",
  });
  expect(fetchMock).not.toHaveBeenCalled();
});

it("достаёт id из ссылок разного вида", () => {
  expect(parsePageId(`https://app.notion.com/p/${ID}#block`)).toBe(ID);
  expect(parsePageId("https://notion.so/01234567-89ab-cdef-0123-456789abcdef")).toBe(ID);
});
