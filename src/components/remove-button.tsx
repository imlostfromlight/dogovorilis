/** Минус у блока: убирает его из итогов, копирования и экспорта. */
export function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title="Убрать"
      onClick={onClick}
      className="-my-2 -mr-3 grid size-11 shrink-0 place-items-center rounded-md text-ink-soft hover:bg-rule hover:text-ink"
    >
      <span aria-hidden className="h-0.5 w-4 bg-current" />
    </button>
  );
}
