import { useSyncExternalStore } from "react";

/** Строка, которая хранится в браузере пользователя и переживает перезагрузку страницы. */
export function createBrowserStore(name: string) {
  const listeners = new Set<() => void>();
  // Запасной вариант: в некоторых режимах браузер запрещает localStorage.
  let inMemory = "";

  function read(): string {
    try {
      return localStorage.getItem(name) ?? inMemory;
    } catch {
      return inMemory;
    }
  }

  /** Возвращает false, если браузер не сохранил значение: например, кончилось место. */
  function write(value: string): boolean {
    let isSaved = true;
    try {
      if (value) localStorage.setItem(name, value);
      else localStorage.removeItem(name);
    } catch {
      isSaved = false;
    }
    inMemory = value;
    for (const notify of listeners) notify();
    return isSaved;
  }

  function subscribe(notify: () => void) {
    listeners.add(notify);
    // Значение могли изменить в другой вкладке.
    window.addEventListener("storage", notify);
    return () => {
      listeners.delete(notify);
      window.removeEventListener("storage", notify);
    };
  }

  return {
    read,
    write,
    // На сервере значения нет: там страница всегда рисуется без него.
    useValue: () => useSyncExternalStore(subscribe, read, () => ""),
  };
}

/** Ключ DeepSeek, который пользователь вставил на сайте. */
export const keyStore = createBrowserStore("deepseek-key");

/** Непустая строка значит, что пользователь скрыл панель истории. */
export const sidebarHiddenStore = createBrowserStore("sidebar-hidden");
