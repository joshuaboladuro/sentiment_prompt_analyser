import { Download } from "lucide-react";
import { resultsToCsv } from "@/analysis/batch";
import type { GroupColumn } from "@/analysis/breakdown";
import { batchReport, type ReportParts } from "@/analysis/report";
import { themeOfEachMessage } from "@/analysis/themes";
import { QUIET_BUTTON } from "./buttonStyle";
import { CopyButton } from "./CopyButton";

interface Props extends ReportParts {
  /** The day of each result, or null when the batch came without dates. */
  days: (string | null)[] | null;
  /** The columns the messages can be split by, one value for each result. */
  columns: GroupColumn[];
}

/** Without this mark at the start, Excel reads accents, curly quotes and emoji in a CSV as gibberish. */
const UTF8_MARK = "\uFEFF";

function download(filename: string, contents: string, type: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type: `${type};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** The ways to take a scored batch away: every row as a CSV, or the write up as Markdown. */
export function BatchDownloads({ days, columns, ...parts }: Props) {
  const csv = () => {
    const { results, themes } = parts;
    const messages = results.map((result) => result.text);
    return resultsToCsv(results, {
      days,
      columns,
      themes: themes && themeOfEachMessage(messages, themes),
    });
  };
  const report = () => batchReport(parts);

  return (
    <>
      <button
        type="button"
        onClick={() => download("sentiment-results.csv", UTF8_MARK + csv(), "text/csv")}
        aria-label="Download results as CSV"
        title="Download results as CSV"
        className={QUIET_BUTTON}
      >
        <Download size={16} aria-hidden />
        CSV
      </button>
      <button
        type="button"
        onClick={() => download("sentiment-report.md", report(), "text/markdown")}
        aria-label="Download report"
        title="Download report"
        className={QUIET_BUTTON}
      >
        <Download size={16} aria-hidden />
        Report
      </button>
      <CopyButton value={report} label="Copy report" copiedLabel="Report copied" iconOnly />
    </>
  );
}
