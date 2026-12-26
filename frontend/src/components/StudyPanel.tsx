"use client";

import { useState } from "react";
import { QUESTIONS, QUESTIONS_PER_SKILL, RAN_ON, SCORES, SKILLS, type Score } from "@/study/study";
import { Card } from "./Card";
import { formatDollars, formatSeconds } from "./raceFormat";
import { Section } from "./Section";
import { StudyQuiz } from "./StudyQuiz";
import { StudyRepeats } from "./StudyRepeats";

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

const INFO = (
  <>
    Each skill has {QUESTIONS_PER_SKILL} questions, written for this project. Every model was asked
    once, on {ranOn}, with the same instructions and light reasoning where it offers any. An answer
    that never reached a letter counts as wrong. Time is the median through the gateway and cost is
    for a thousand answers this short. With {QUESTIONS.length} questions, a gap of a few marks can
    be luck, and a full score means these questions were too easy to separate the best models.
  </>
);

export function StudyPanel() {
  const [filter, setFilter] = useState("all");
  const { keep } = FILTERS.find(({ id }) => id === filter) ?? FILTERS[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">
          How well do language models understand language?
        </h2>
        <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat name="Models" value={String(SCORES.length)} detail="open and closed" />
          <Stat
            name="Questions"
            value={String(QUESTIONS.length)}
            detail={`${SKILLS.length} skills, from idioms to what is left unsaid`}
          />
          <Stat
            name="Full marks"
            value={String(perfect.length)}
            detail={`with open weights: ${perfectOpen.map(({ model }) => model.name).join(", ")}`}
          />
          <Stat name="Hardest skill" value={hardest.skill} detail="the most marks lost" />
        </dl>
      </div>

      <Card aria-label="Results">
        <Section title={`Marks out of ${QUESTIONS_PER_SKILL} for each skill`} info={INFO}>
          <div role="group" aria-label="Which models to show" className="flex flex-wrap gap-2">
            {FILTERS.map(({ id, name }) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={`rounded-full border px-3 py-1 text-sm transition ${
                  filter === id
                    ? "border-ink bg-ink text-page"
                    : "border-line text-soft hover:border-muted"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <ResultsTable scores={SCORES.filter(keep)} />
        </Section>
      </Card>

      <StudyRepeats />

      <StudyQuiz />
    </div>
  );
}

function Stat({ name, value, detail }: { name: string; value: string; detail: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 transition duration-300 hover:border-faint hover:shadow-lg hover:shadow-black/5">
      <dt className="text-sm text-muted">{name}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
      <dd className="mt-1 text-xs text-muted">{detail}</dd>
    </div>
  );
}

const CELL = "px-2 py-2 text-right tabular-nums";

function ResultsTable({ scores }: { scores: Score[] }) {
  return (
    <div tabIndex={0} role="region" aria-label="Results table" className="mt-4 overflow-x-auto">
      <table className="w-full text-sm text-ink">
        <thead className="text-xs text-muted">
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
            <tr key={model.id} className="border-t border-line transition-colors hover:bg-sunken">
              <th className="whitespace-nowrap py-2 pr-3 text-left font-medium">
                {model.name}
                <span className="block text-xs font-normal text-muted">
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
  "text-muted",
  "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100",
  "bg-amber-200 text-amber-950 dark:bg-amber-900 dark:text-amber-50",
  "bg-orange-300 text-orange-950 dark:bg-orange-800 dark:text-orange-50",
  "bg-orange-400 text-orange-950 dark:bg-orange-700 dark:text-white",
];

function SkillCell({ right }: { right: number }) {
  const missed = QUESTIONS_PER_SKILL - right;
  return (
    <span
      className={`block rounded py-2 text-center tabular-nums transition-transform hover:scale-110 motion-reduce:transform-none ${SHADES[Math.min(missed, SHADES.length - 1)]}`}
    >
      {right}
    </span>
  );
}
