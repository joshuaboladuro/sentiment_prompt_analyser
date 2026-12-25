"use client";

import { motion } from "framer-motion";
import { formatTenths, toTenths } from "@/analysis/percent";
import { LABELS, type Scores } from "@/analysis/types";
import { LABEL_STYLE } from "./labelStyle";

export function ScoreBars({ scores }: { scores: Scores }) {
  const tenths = toTenths(scores);

  return (
    <dl className="w-full space-y-3">
      {LABELS.map((label) => {
        const { name, color, text } = LABEL_STYLE[label];
        return (
          <div key={label} className="grid grid-cols-[1fr_auto] items-baseline gap-y-1.5 text-sm">
            <dt className="text-zinc-600 dark:text-zinc-300">{name}</dt>
            <dd className={`font-semibold tabular-nums ${text}`}>{formatTenths(tenths[label])}</dd>
            <dd
              aria-hidden
              className="col-span-2 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${tenths[label] / 10}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{ background: color }}
              />
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
