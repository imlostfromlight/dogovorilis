import type { ComponentProps, ReactNode } from "react";

type Props = { onToggleHistory: () => void; children: ReactNode };

/** children — действия справа. */
export function SiteHeader({ onToggleHistory, children }: Props) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-rule px-5 py-2 sm:px-8 xl:px-5">
      <button
        type="button"
        aria-label="История"
        title="История"
        onClick={onToggleHistory}
        className="-ml-3 grid size-11 place-items-center rounded-md hover:bg-desk"
      >
        {/* Три полоски — привычный значок боковой панели. */}
        <span
          aria-hidden
          className="h-3.5 w-5 border-y-2 border-current bg-[linear-gradient(currentColor,currentColor)] bg-size-[100%_2px] bg-center bg-no-repeat"
        />
      </button>
      <p className="text-xl font-semibold tracking-tight">
        <span className="bg-linear-to-t from-marker from-35% to-transparent to-35% px-0.5 dark:from-marker/45">
          Договорились
        </span>
      </p>
      <p className="hidden text-ink-soft md:block">Резюме и задачи из текста встречи</p>
      <div className="ml-auto flex flex-wrap items-center gap-x-5">{children}</div>
    </header>
  );
}

export function HeaderButton(props: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className="min-h-11 underline underline-offset-4 hover:no-underline disabled:opacity-60"
      {...props}
    />
  );
}
