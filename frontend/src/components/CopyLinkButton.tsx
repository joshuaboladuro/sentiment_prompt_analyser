"use client";

import { Link } from "lucide-react";
import { buildShareLink } from "@/analysis/shareLink";
import { CopyButton } from "./CopyButton";

export function CopyLinkButton({ text }: { text: string }) {
  return (
    <CopyButton
      value={() => buildShareLink(text, window.location.href)}
      label="Copy link to this result"
      copiedLabel="Link copied"
      icon={Link}
      iconOnly
    />
  );
}
