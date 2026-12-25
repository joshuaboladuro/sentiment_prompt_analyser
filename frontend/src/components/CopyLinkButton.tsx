"use client";

import { useEffect, useState } from "react";
import { buildShareLink } from "@/analysis/shareLink";

const CONFIRMATION_MS = 2000;

export function CopyLinkButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), CONFIRMATION_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await navigator.clipboard.writeText(buildShareLink(text, window.location.href));
    setCopied(true);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
    >
      {copied ? "Link copied" : "Copy link to this result"}
    </button>
  );
}
