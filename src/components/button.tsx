import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-ink text-sheet hover:bg-ink/85",
  secondary: "border border-ink/25 hover:border-ink",
};

type Props = ComponentProps<"button"> & { variant?: keyof typeof VARIANTS };

export function Button({ variant = "secondary", className = "", ...props }: Props) {
  return (
    <button
      type="button"
      className={`min-h-11 rounded-md px-5 font-medium transition-colors disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
