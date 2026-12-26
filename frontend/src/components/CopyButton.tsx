"use client";

import { Check, Copy, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { ICON_BUTTON, QUIET_BUTTON } from "./buttonStyle";

const CONFIRMATION_MS = 2000;

interface Props {
  /** Read when the button is pressed, so the value can depend on the page as it is then. */
  value: () => string;
  label: string;
  copiedLabel: string;
  icon?: LucideIcon;
  iconOnly?: boolean;
}

export function CopyButton({ value, label, copiedLabel, icon, iconOnly = false }: Props) {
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

  const Icon = copied ? Check : (icon ?? Copy);
  return (
    <button
      type="button"
      onClick={copy}
      title={iconOnly ? label : undefined}
      className={iconOnly ? ICON_BUTTON : QUIET_BUTTON}
    >
      <Icon size={16} aria-hidden />
      <span className={iconOnly ? "sr-only" : ""}>{copied ? copiedLabel : label}</span>
    </button>
  );
}
