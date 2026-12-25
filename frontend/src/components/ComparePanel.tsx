"use client";

import { useState } from "react";
import { compareScores, describeChange } from "@/analysis/compare";
import { formatPoints, formatTenths } from "@/analysis/percent";
import type { Scores } from "@/analysis/types";
import { useLiveSentiment } from "@/analysis/useLiveSentiment";
import { useSimilarity } from "@/analysis/useSimilarity";
import { QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { EXAMPLE_PAIR } from "./examples";
import { LABEL_STYLE } from "./labelStyle";
import { ResultCard } from "./ResultCard";
import { VersionDiff } from "./VersionDiff";

interface Props {
  classify: (texts: string[]) => Promise<Scores[]>;
  embed: (texts: string[]) => Promise<number[][]>;
}

const MAX_LENGTH = 2000;

export function ComparePanel({ classify, embed }: Props) {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const firstResult = useLiveSentiment(first, classify).result?.overall;
  const secondResult = useLiveSentiment(second, classify).result?.overall;
  const closeness = useSimilarity(first, second, embed);

  const swap = () => {
    setFirst(second);
    setSecond(first);
  };
  const useExample = () => {
    setFirst(EXAMPLE_PAIR.first);
    setSecond(EXAMPLE_PAIR.second);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={useExample} className={QUIET_BUTTON}>
          Try an example pair
        </button>
        <button type="button" onClick={swap} disabled={!first && !second} className={QUIET_BUTTON}>
          Swap the two versions
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-6">
          <CompareInput name="First version" value={first} onChange={setFirst} />
          {firstResult && <ResultCard result={firstResult} />}
        </Card>
        <Card className="flex flex-col gap-6">
          <CompareInput name="Second version" value={second} onChange={setSecond} />
          {secondResult && <ResultCard result={secondResult} />}
        </Card>
      </div>

      <Card aria-label="Difference" className="space-y-6">
        {firstResult && secondResult ? (
          <>
            <p className="text-lg font-medium text-zinc-900 dark:text-zinc-100">
              {describeChange(firstResult.scores, secondResult.scores)}
            </p>
            <ChangeTable before={firstResult.scores} after={secondResult.scores} />
            <VersionDiff first={firstResult.text} second={secondResult.text} />
            {closeness !== null && <Closeness value={closeness} />}
          </>
        ) : (
          <p className="text-center text-sm text-zinc-500 dark:text-zinc-400">
            Write two versions of a message to see how the wording changes the score.
          </p>
        )}
      </Card>
    </div>
  );
}

interface InputProps {
  name: string;
  value: string;
  onChange: (value: string) => void;
}

function CompareInput({ name, value, onChange }: InputProps) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {name}
      </span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Type or paste a message..."
        rows={3}
        maxLength={MAX_LENGTH}
        className="mt-2 w-full resize-none bg-transparent text-lg leading-relaxed text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:placeholder:text-zinc-400 dark:text-zinc-100"
      />
    </label>
  );
}

function Closeness({ value }: { value: number }) {
  return (
    <p className="border-t border-zinc-100 pt-4 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
      Meaning kept:{" "}
      <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
        {value.toFixed(3)}
      </span>{" "}
      cosine similarity between the sentence embeddings of the two versions. 1.000 means they say
      the same thing, so a rewrite that changes the tone and keeps the point should stay high.
    </p>
  );
}

function ChangeTable({ before, after }: { before: Scores; after: Scores }) {
  return (
    <table className="w-full text-left text-sm">
      <caption className="mb-3 text-left text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        From the first version to the second
      </caption>
      <thead className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        <tr>
          <th className="pb-2 font-medium">Label</th>
          <th className="pb-2 text-right font-medium">First</th>
          <th className="pb-2 text-right font-medium">Second</th>
          <th className="pb-2 text-right font-medium">Change in points</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-100 tabular-nums text-zinc-700 dark:divide-zinc-800 dark:text-zinc-300">
        {compareScores(before, after).map(({ label, beforeTenths, afterTenths, changeTenths }) => (
          <tr key={label}>
            <th className={`py-2 font-medium ${LABEL_STYLE[label].text}`}>
              {LABEL_STYLE[label].name}
            </th>
            <td className="py-2 text-right">{formatTenths(beforeTenths)}</td>
            <td className="py-2 text-right">{formatTenths(afterTenths)}</td>
            <td className="py-2 text-right font-semibold text-zinc-900 dark:text-zinc-100">
              {formatPoints(changeTenths / 1000)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
