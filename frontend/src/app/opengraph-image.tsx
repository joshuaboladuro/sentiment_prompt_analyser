import { ImageResponse } from "next/og";
import { LABELS } from "@/analysis/types";
import { LABEL_STYLE } from "@/components/labelStyle";

export const alt = "Sentiment Prompt Analyser";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when the link is shared. It carries no scores, so nothing on it can go stale. */
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        background: "#fafafa",
        color: "#18181b",
      }}
    >
      <div style={{ display: "flex", fontSize: 76, fontWeight: 700, letterSpacing: -2 }}>
        Sentiment Prompt Analyser
      </div>
      <div style={{ display: "flex", marginTop: 24, fontSize: 34, color: "#52525b" }}>
        What a message really says, to one decimal place. Small open models, running in your
        browser.
      </div>
      <div style={{ display: "flex", marginTop: 56, gap: 20 }}>
        {LABELS.map((label) => (
          <div
            key={label}
            style={{
              display: "flex",
              padding: "14px 32px",
              borderRadius: 999,
              fontSize: 30,
              color: "#ffffff",
              background: LABEL_STYLE[label].color,
            }}
          >
            {LABEL_STYLE[label].name}
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}
