"use client";

import { useMemo, useRef, useState } from "react";
import {
  MAX_MESSAGES,
  analyseInChunks,
  type BatchModels,
  type BatchResult,
} from "@/analysis/batch";
import { breakDown, type GroupColumn } from "@/analysis/breakdown";
import { describeLoad, messagesFromFile, messagesFromLines } from "@/analysis/loadFile";
import { MIN_THEME_SIZE, type Theme } from "@/analysis/themes";
import { buildTimeline } from "@/analysis/timeline";
import { BatchDownloads } from "./BatchDownloads";
import { BatchProgress } from "./BatchProgress";
import { BatchResults } from "./BatchResults";
import { BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { EXAMPLE_REVIEWS, EXAMPLE_REVIEW_DAYS, EXAMPLE_REVIEW_TEAMS } from "./examples";
import { ExamplesButton } from "./ExamplesButton";
import { GroupSplit } from "./GroupSplit";
import { OverTime } from "./OverTime";
import { ThemePanel, type ThemePanelProps } from "./ThemePanel";
import { UploadButton } from "./UploadButton";

/** What came beside the messages, with one entry for each of them in the same order. */
interface Beside {
  days: (string | null)[] | null;
  columns: GroupColumn[];
}

const NOTHING: Beside = { days: null, columns: [] };
const EXAMPLES_BESIDE: Beside = {
  days: EXAMPLE_REVIEW_DAYS,
  columns: [{ column: "team", values: EXAMPLE_REVIEW_TEAMS }],
};

interface Props extends BatchModels, Pick<ThemePanelProps, "embed" | "groupByMeaning"> {}

export function BatchPanel({ classify, readEmotions, embed, groupByMeaning }: Props) {
  const [input, setInput] = useState("");
  const [results, setResults] = useState<BatchResult[] | null>(null);
  const [themes, setThemes] = useState<Theme[] | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileNote, setFileNote] = useState<string | null>(null);
  /** What came beside the messages in the box, until the box is edited and they no longer line up. */
  const [beside, setBeside] = useState(NOTHING);
  /** What came beside the messages that were scored, which outlives later edits to the box. */
  const [scoredBeside, setScoredBeside] = useState(NOTHING);
  const [splitBy, setSplitBy] = useState<string | null>(null);
  /** How many messages the last run was asked to score, when it was stopped before the end. */
  const [stoppedShortOf, setStoppedShortOf] = useState<number | null>(null);
  const stopper = useRef<AbortController | null>(null);

  const messages = messagesFromLines(input);
  const overLimit = messages.length > MAX_MESSAGES;
  const running = done !== null;
  const timeline = useMemo(
    () => (results && scoredBeside.days ? buildTimeline(results, scoredBeside.days) : null),
    [results, scoredBeside],
  );
  const breakdown = useMemo(() => {
    const { columns } = scoredBeside;
    const chosen = columns.find(({ column }) => column === splitBy) ?? columns[0];
    return results && chosen ? breakDown(results, chosen) : null;
  }, [results, scoredBeside, splitBy]);

  const replaceInput = (text: string, itsBeside = NOTHING) => {
    setInput(text);
    setFileNote(null);
    setBeside(itsBeside);
    setResults(null);
    setThemes(null);
    setScoredBeside(NOTHING);
    setStoppedShortOf(null);
  };

  const loadFile = async (file: File) => {
    const loaded = await messagesFromFile(file);
    replaceInput(loaded.messages.join("\n"), {
      days: loaded.dates?.days ?? null,
      columns: loaded.groups,
    });
    setFileNote(describeLoad(file.name, loaded));
  };

  const run = async (texts: string[], itsBeside: Beside) => {
    setError(null);
    setDone(0);
    // Themes only describe the results they were found in.
    setThemes(null);
    setStoppedShortOf(null);
    stopper.current = new AbortController();
    try {
      const scored = await analyseInChunks(
        texts,
        { classify, readEmotions },
        setDone,
        stopper.current.signal,
      );
      setResults(scored);
      setScoredBeside({ ...itsBeside, days: itsBeside.days?.slice(0, scored.length) ?? null });
      setStoppedShortOf(scored.length < texts.length ? texts.length : null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The batch could not be analysed.");
    } finally {
      setDone(null);
    }
  };

  const runExamples = () => {
    replaceInput(EXAMPLE_REVIEWS.join("\n"), EXAMPLES_BESIDE);
    run(EXAMPLE_REVIEWS, EXAMPLES_BESIDE);
  };

  return (
    <div className="space-y-5">
      <Card className="flex flex-col gap-4">
        <textarea
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setFileNote(null);
            setBeside(NOTHING);
          }}
          placeholder={
            "Paste one message per line...\nLoved the new update\nStill waiting on a refund"
          }
          rows={6}
          readOnly={running}
          aria-label="Messages to analyse, one per line"
          className="w-full resize-y max-sm:h-28 bg-transparent leading-relaxed text-ink placeholder:text-muted focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => run(messages, beside)}
            disabled={messages.length === 0 || overLimit || running}
            className={BUTTON}
          >
            {running
              ? `Analysing ${done} of ${messages.length}`
              : `Analyse ${messages.length} ${messages.length === 1 ? "message" : "messages"}`}
          </button>
          <ExamplesButton disabled={running} onClick={runExamples} />
          <UploadButton
            files="a .csv or .txt file"
            accept=".csv,.txt,text/csv,text/plain"
            disabled={running}
            onFile={loadFile}
          />
          <p className="text-xs text-muted sm:ml-auto">
            {overLimit
              ? `That is ${messages.length} messages. The limit is ${MAX_MESSAGES} at a time.`
              : `Up to ${MAX_MESSAGES}, one per line. Read in your browser, never uploaded.`}
          </p>
        </div>
        {running && (
          <BatchProgress
            done={done}
            total={messages.length}
            onStop={() => stopper.current?.abort()}
          />
        )}
        {fileNote && (
          <p role="status" className="text-sm text-soft">
            {fileNote}
          </p>
        )}
        {results && stoppedShortOf && (
          <p role="status" className="text-sm text-soft">
            Stopped after {results.length} of {stoppedShortOf} messages. Everything below covers
            those {results.length}.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
      </Card>

      {results && (
        <BatchResults
          results={results}
          actions={
            <BatchDownloads
              results={results}
              days={scoredBeside.days}
              columns={scoredBeside.columns}
              themes={themes}
              timeline={timeline}
              breakdown={breakdown}
            />
          }
        />
      )}
      {breakdown && (
        <GroupSplit
          breakdown={breakdown}
          columns={scoredBeside.columns.map(({ column }) => column)}
          onColumn={setSplitBy}
        />
      )}
      {timeline && <OverTime timeline={timeline} />}
      {results && results.length >= MIN_THEME_SIZE && (
        <ThemePanel
          results={results}
          themes={themes}
          onThemes={setThemes}
          embed={embed}
          groupByMeaning={groupByMeaning}
        />
      )}
    </div>
  );
}
