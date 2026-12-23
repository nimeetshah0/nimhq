import type { ReactNode } from "react";

/**
 * Wrapper preserved for section/card spacing and layout. Renders immediately
 * visible with zero client JavaScript, zero hydration re-renders, and no
 * forced layout reads on mount.
 */
export function Reveal({
  children,
  className = "",
  delay: _delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return <div className={className}>{children}</div>;
}
