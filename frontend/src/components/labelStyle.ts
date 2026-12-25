import type { Label } from "@/analysis/types";

export const LABEL_STYLE: Record<Label, { name: string; color: string }> = {
  positive: { name: "Positive", color: "#10b981" },
  neutral: { name: "Neutral", color: "#6b7280" },
  negative: { name: "Negative", color: "#ef4444" },
};
