import type { ComponentProps } from "react";

export function SectionTitle(props: ComponentProps<"h2">) {
  return <h2 className="text-2xl font-semibold tracking-tight outline-none" {...props} />;
}
