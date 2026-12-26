import { z } from "zod";
import type { MeetingResult } from "@/lib/meeting";
import { findQuote } from "@/lib/quotes";
import { AppError } from "./app-error";
import { askModel } from "./llm";

const TIMEOUT_MS = 50_000;

// Модель иногда пишет "" вместо null: для нас это одно и то же.
const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || null);

const answerSchema = z.object({
  summary: z.string().trim().min(1),
  tasks: z.array(
    z.object({
      title: z.string().trim().min(1),
      assignee: optionalText,
      deadline: optionalText,
      // Дата нужна только для порядка задач: если она испорчена, обходимся без неё.
      dueDate: z.iso.date().nullable().catch(null),
      quote: optionalText,
    }),
  ),
});

/**
 * Текст встречи → проверенный результат. Непонятный ответ модели запрашиваем ещё раз.
 * userKey — ключ пользователя; без него запрос идёт с ключом сервера.
 */
export async function summarize(text: string, userKey?: string): Promise<MeetingResult> {
  // Таймаут общий на обе попытки, чтобы пользователь не ждал дольше минуты.
  const signal = AbortSignal.timeout(TIMEOUT_MS);

  try {
    return parseAnswer(await askModel(text, signal, userKey), text);
  } catch (error) {
    if (!(error instanceof AppError) || error.code !== "bad_answer") throw error;
    return parseAnswer(await askModel(text, signal, userKey), text);
  }
}

export function parseAnswer(raw: string, text: string): MeetingResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new AppError("bad_answer", "Ответ модели не JSON");
  }

  const answer = answerSchema.safeParse(json);
  if (!answer.success) {
    throw new AppError("bad_answer", `Не та структура: ${z.prettifyError(answer.error)}`);
  }

  return {
    summary: answer.data.summary,
    tasks: answer.data.tasks.map((task) => ({
      ...task,
      quote: task.quote ? findQuote(text, task.quote) : null,
    })),
  };
}
