import type { ErrorCode } from "@/lib/meeting";

/** Ожидаемая ошибка: code уходит пользователю, details остаются в логах сервера. */
export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    details: string = code,
  ) {
    super(details);
    this.name = "AppError";
  }
}
