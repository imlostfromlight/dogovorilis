import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { toExportData, toMarkdown } from "@/lib/export-text";
import { ERROR_MESSAGES } from "@/lib/meeting";
import { checkMeetingText, reportError } from "./http";
import { checkRateLimit } from "./rate-limit";
import { summarize } from "./summarize";

/**
 * MCP — общий протокол, через который ИИ-приложения вызывают чужие инструменты.
 * Инструмент один: он делает то же, что и кнопка «Получить итоги».
 */
export function createMcpServer(request: Request): McpServer {
  const server = new McpServer({ name: "dogovorilis", version: "1.0.0" });

  server.registerTool(
    "summarize_meeting",
    {
      title: "Итоги встречи",
      description:
        "Делает из текста или расшифровки встречи краткое резюме и список задач. " +
        "У задачи есть ответственный, срок и дословная цитата. Если ответственного или срок " +
        "на встрече не назвали, там null: не додумывай их.",
      inputSchema: z.object({
        text: z.string().describe("Полный текст встречи без сокращений и пересказа"),
      }),
      outputSchema: z.object({
        summary: z.string(),
        tasks: z.array(
          z.object({
            title: z.string(),
            assignee: z.string().nullable(),
            deadline: z.string().nullable(),
            quote: z.string().nullable(),
          }),
        ),
      }),
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ text }) => {
      try {
        checkMeetingText(text);
        await checkRateLimit(request);
        const { summary = "", tasks = [] } = toExportData(await summarize(text), text);
        return {
          content: [{ type: "text", text: toMarkdown({ summary, tasks }) }],
          structuredContent: { summary, tasks },
        };
      } catch (error) {
        const code = reportError("mcp", error);
        return { isError: true, content: [{ type: "text", text: ERROR_MESSAGES[code] }] };
      }
    },
  );

  return server;
}
