import type React from "react";

/** END Design monogram: a square with the studio's initial. */
export function LogoIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <rect x="1" y="1" width="22" height="22" rx="5" fill="currentColor" />
      <path d="M8 7h8M8 12h6M8 17h8M8 7v10" stroke="var(--sidebar, #000)" strokeWidth="2" strokeLinecap="square" />
    </svg>
  );
}
