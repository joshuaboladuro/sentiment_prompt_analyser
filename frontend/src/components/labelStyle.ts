import type { Label } from "@/analysis/types";

interface LabelStyle {
  name: string;
  /** Fill for bars, borders and the face. */
  color: string;
  /** The fill colours are too light to read as text on the page, so text gets a stronger shade. */
  text: string;
}

export const LABEL_STYLE: Record<Label, LabelStyle> = {
  positive: { name: "Positive", color: "#10b981", text: "text-emerald-700 dark:text-emerald-400" },
  neutral: { name: "Neutral", color: "#6b7280", text: "text-gray-600 dark:text-gray-400" },
  negative: { name: "Negative", color: "#ef4444", text: "text-red-700 dark:text-red-400" },
};

/** Turns a #rrggbb colour into an rgba() value with the given opacity. */
export function withAlpha(hex: string, alpha: number): string {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `rgba(${red}, ${green}, ${blue}, ${alpha.toFixed(2)})`;
}
