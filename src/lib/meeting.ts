// Общий контракт клиента и сервера: что отправляем, что получаем, какие бывают ошибки.

export const MAX_TEXT_LENGTH = 100_000;

/** Место цитаты в исходном тексте: индексы для text.slice(start, end). */
export type QuoteRange = { start: number; end: number };

export type Task = {
  title: string;
  /** null, если на встрече никого не назвали. */
  assignee: string | null;
  /** Срок словами участников; null, если срок не назвали. */
  deadline: string | null;
  /** Предполагаемая дата срока, только для сортировки. null, если дату не понять. */
  dueDate?: string | null;
  /** null, если цитаты модели нет в тексте: такую задачу надо проверить вручную. */
  quote: QuoteRange | null;
};

export type MeetingResult = { summary: string; tasks: Task[] };

export const ERROR_MESSAGES = {
  empty_text: "Введите текст встречи: без него нечего обрабатывать.",
  text_too_long: `Текст слишком длинный. Можно до ${MAX_TEXT_LENGTH.toLocaleString("ru-RU")} символов: сократите его или обработайте встречу по частям.`,
  bad_request: "Не удалось прочитать запрос. Обновите страницу и попробуйте ещё раз.",
  rate_limited: "Слишком много запросов подряд. Подождите минуту и повторите.",
  timeout: "Обработка заняла слишком много времени. Попробуйте ещё раз или сократите текст.",
  provider_unavailable: "Языковая модель сейчас недоступна или перегружена. Повторите через минуту.",
  bad_answer: "Модель вернула ответ, который не удалось разобрать. Обычно помогает повторить запрос.",
  misconfigured: "Сервис временно не может обратиться к модели. Нужно вмешательство разработчика.",
  key_missing: "На сервере нет ключа модели. Укажите свой ключ DeepSeek на странице приложения.",
  key_rejected: "DeepSeek не принял ваш ключ. Проверьте, что он скопирован целиком и не удалён.",
  key_no_balance: "На балансе вашего ключа DeepSeek закончились деньги. Пополните его или укажите другой ключ.",
  notion_token: "Notion не принял ключ. Проверьте, что он скопирован целиком и не отозван.",
  notion_page: "Не удалось открыть страницу Notion. Проверьте ссылку и доступ ключа к этой странице.",
  notion_unavailable: "Notion сейчас не отвечает. Повторите через минуту.",
  internal: "На сервере что-то пошло не так. Попробуйте ещё раз.",
  network: "Нет связи с сервером. Проверьте интернет и повторите.",
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === "string" && Object.hasOwn(ERROR_MESSAGES, value);
}
