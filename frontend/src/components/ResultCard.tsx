"use client";

import { motion } from "framer-motion";
import { topLabel, type SentimentResult } from "@/analysis/types";
import { AnimatedFace } from "./AnimatedFace";
import { LABEL_STYLE } from "./labelStyle";
import { ScoreBars } from "./ScoreBars";

export function ResultCard({ result }: { result: SentimentResult }) {
  const label = topLabel(result.scores);
  const { name, color } = LABEL_STYLE[label];

  return (
    <div
      className="rounded-2xl border bg-white dark:bg-zinc-900 shadow-sm p-8 overflow-hidden relative"
      style={{ borderColor: `${color}2e` }}
    >
      <div className="absolute inset-0 pointer-events-none" style={{ background: `${color}14` }} />
      <div className="relative flex flex-col items-center text-center">
        <AnimatedFace label={label} color={color} />
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mt-4 text-3xl font-semibold tracking-tight"
          style={{ color }}
        >
          {name}
        </motion.div>
        <div className="mt-6 w-full max-w-sm text-left">
          <ScoreBars scores={result.scores} />
        </div>
        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400 italic max-w-md">
          &ldquo;{result.text}&rdquo;
        </p>
      </div>
    </div>
  );
}
