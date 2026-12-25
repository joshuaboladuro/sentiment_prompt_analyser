import { resultsToCsv, type BatchResult } from "@/analysis/batch";
import { batchReport } from "@/analysis/report";
import { themeOfEachMessage, type Theme } from "@/analysis/themes";
import type { Timeline } from "@/analysis/timeline";
import { QUIET_BUTTON } from "./buttonStyle";
import { CopyButton } from "./CopyButton";

interface Props {
  results: BatchResult[];
  /** The day of each result, or null when the batch came without dates. */
  days: (string | null)[] | null;
  themes: Theme[] | null;
  timeline: Timeline | null;
}

function download(filename: string, contents: string, type: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type: `${type};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** The ways to take a scored batch away: every row as a CSV, or the write up as Markdown. */
export function BatchDownloads({ results, days, themes, timeline }: Props) {
  const csv = () => {
    const messages = results.map((result) => result.text);
    return resultsToCsv(results, { days, themes: themes && themeOfEachMessage(messages, themes) });
  };
  const report = () => batchReport({ results, themes, timeline });

  return (
    <>
      <button
        type="button"
        onClick={() => download("sentiment-results.csv", csv(), "text/csv")}
        className={QUIET_BUTTON}
      >
        Download results as CSV
      </button>
      <button
        type="button"
        onClick={() => download("sentiment-report.md", report(), "text/markdown")}
        className={QUIET_BUTTON}
      >
        Download report
      </button>
      <CopyButton
        value={report}
        label="Copy report"
        copiedLabel="Report copied"
        className={QUIET_BUTTON}
      />
    </>
  );
}
