"use client";

import { useEffect, useState } from "react";

const CONFIRMATION_MS = 2000;

interface Props {
  /** Read when the button is pressed, so the value can depend on the page as it is then. */
  value: () => string;
  label: string;
  copiedLabel: string;
  className?: string;
}

const LINK_STYLE =
  "text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100";

export function CopyButton({ value, label, copiedLabel, className = LINK_STYLE }: Props) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), CONFIRMATION_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await navigator.clipboard.writeText(value());
    setCopied(true);
  };

  return (
    <button type="button" onClick={copy} className={className}>
      {copied ? copiedLabel : label}
    </button>
  );
}
