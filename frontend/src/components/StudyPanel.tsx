"use client";

import { useState } from "react";
import { QUESTIONS, QUESTIONS_PER_SKILL, RAN_ON, SCORES, SKILLS, type Score } from "@/study/study";
import { Card } from "./Card";
import { formatDollars, formatSeconds } from "./raceFormat";
import { StudyQuiz } from "./StudyQuiz";

const FILTERS = [
  { id: "all", name: "All models", keep: () => true },
  { id: "open", name: "Open weights", keep: ({ model }: Score) => model.openWeights },
  { id: "closed", name: "Closed", keep: ({ model }: Score) => !model.openWeights },
];

const perfect = SCORES.filter(({ right }) => right === QUESTIONS.length);
const perfectOpen = perfect.filter(({ model }) => model.openWeights);

/** The skill the models lost the most marks on between them. */
const hardest = SKILLS.map((skill, index) => ({
  skill,
  right: SCORES.reduce((total, { bySkill }) => total + bySkill[index], 0),
})).sort((a, b) => a.right - b.right)[0];

const ranOn = new Date(`${RAN_ON}T00:00:00Z`).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function StudyPanel() {
  const [filter, setFilter] = useState("all");
  const { keep } = FILTERS.find(({ id }) => id === filter) ?? FILTERS[0];

  return (
    <div className="space-y-6">
      <div className="max-w-3xl space-y-3 text-zinc-600 dark:text-zinc-300">
        <h2 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          How well do language models understand language?
        </h2>
        <p>
          {SCORES.length} models answered the same {QUESTIONS.length} questions about sarcasm,
          idioms, who a word refers to and what is left unsaid. Of the {perfect.length} that got
          every one right, {perfectOpen.length} {perfectOpen.length === 1 ? "has" : "have"} open
          weights: {perfectOpen.map(({ model }) => model.name).join(", ")}. {hardest.skill} was the
          hardest skill.
        </p>
      </div>

      <Card aria-label="Results">
        <div role="group" aria-label="Which models to show" className="flex flex-wrap gap-2">
          {FILTERS.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                filter === id
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                  : "border-zinc-200 text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-200"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
        <ResultsTable scores={SCORES.filter(keep)} />
        <p className="mt-4 max-w-3xl text-xs text-zinc-500 dark:text-zinc-400">
          Each skill has {QUESTIONS_PER_SKILL} questions, written for this project. Every model was
          asked once, on {ranOn}, with the same instructions and light reasoning where it offers
          any. An answer that never reached a letter counts as wrong. Time is the median through the
          gateway and cost is for a thousand answers this short. With {QUESTIONS.length} questions,
          a gap of one or two is not a real difference, and a full score means these questions were
          too easy to separate the best models.
        </p>
      </Card>

      <StudyQuiz />
    </div>
  );
}

const CELL = "px-2 py-2 text-right tabular-nums";

function ResultsTable({ scores }: { scores: Score[] }) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Results table"
      className="mt-4 overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"
    >
      <table className="w-full text-sm text-zinc-800 dark:text-zinc-200">
        <thead className="text-xs text-zinc-500 dark:text-zinc-400">
          <tr className="align-bottom">
            <th className="py-2 pr-3 text-left font-medium">Model</th>
            <th className={`${CELL} font-medium`}>Right</th>
            {SKILLS.map((skill) => (
              <th key={skill} className="min-w-[4.25rem] px-1 py-2 text-center font-medium">
                {skill}
              </th>
            ))}
            <th className={`${CELL} font-medium`}>Time</th>
            <th className={`${CELL} font-medium`}>Cost of 1,000</th>
          </tr>
        </thead>
        <tbody>
          {scores.map(({ model, right, bySkill, medianMilliseconds, dollars }) => (
            <tr key={model.id} className="border-t border-zinc-100 dark:border-zinc-800">
              <th className="whitespace-nowrap py-2 pr-3 text-left font-medium">
                {model.name}
                <span className="block text-xs font-normal text-zinc-500 dark:text-zinc-400">
                  {model.maker}, {model.openWeights ? "open weights" : "closed"}
                </span>
              </th>
              <td className={`${CELL} whitespace-nowrap font-semibold`}>
                {right} of {QUESTIONS.length}
              </td>
              {bySkill.map((count, index) => (
                <td key={SKILLS[index]} className="p-0.5">
                  <SkillCell right={count} />
                </td>
              ))}
              <td className={CELL}>{formatSeconds(medianMilliseconds)}</td>
              <td className={CELL}>{formatDollars(dollars)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Misses stand out: a full score is quiet and each wrong answer darkens the cell. */
const SHADES = [
  "text-zinc-500 dark:text-zinc-400",
  "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100",
  "bg-amber-200 text-amber-950 dark:bg-amber-900 dark:text-amber-50",
  "bg-orange-300 text-orange-950 dark:bg-orange-800 dark:text-orange-50",
  "bg-orange-400 text-orange-950 dark:bg-orange-700 dark:text-white",
];

function SkillCell({ right }: { right: number }) {
  const missed = QUESTIONS_PER_SKILL - right;
  return (
    <span
      className={`block rounded py-2 text-center tabular-nums ${SHADES[Math.min(missed, SHADES.length - 1)]}`}
    >
      {right}
    </span>
  );
}
