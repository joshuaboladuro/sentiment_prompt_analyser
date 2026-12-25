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
        const { name, color } = LABEL_STYLE[label];
        return (
          <div key={label}>
            <div className="flex items-baseline justify-between text-sm mb-1.5">
              <dt className="text-zinc-600 dark:text-zinc-300">{name}</dt>
              <dd className="font-semibold tabular-nums" style={{ color }}>
                {formatTenths(tenths[label])}
              </dd>
            </div>
            <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${tenths[label] / 10}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{ background: color }}
              />
            </div>
          </div>
        );
      })}
    </dl>
  );
}
