"use client";

import { useState, type FormEvent } from "react";
import { VISITOR_DAILY_CALLS } from "@/agent/limits";
import { MODELS } from "@/agent/models";
import { MAX_QUESTION_LENGTH } from "@/library/question";
import { useLibrary } from "@/library/useLibrary";
import { useRace } from "@/library/useRace";
import { BUTTON, QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { LibraryCard } from "./LibraryCard";
import { MemoryList } from "./MemoryList";
import { RaceView } from "./RaceView";
import { Section } from "./Section";
import { Standings } from "./Standings";

const MODELS_PER_RACE = 3;
const FIRST_PICK = ["mistral/ministral-3b", "meta/llama-3.1-8b", "openai/gpt-oss-20b"];

const MODEL_GROUPS = [
  { heading: "Open weights", models: MODELS.filter((model) => model.openWeights) },
  { heading: "Closed", models: MODELS.filter((model) => !model.openWeights) },
];

const EXAMPLE_QUESTIONS = [
  "What goes wrong with deliveries?",
  "Why are people asking for refunds?",
  "What do customers like most?",
];

const ASK_INFO =
  "The models answer side by side from the same passages, so you can see which works best on your own text. Your library stays in this browser. When you ask, the question, the passages found and any kept answers used are sent to the models. Nothing is stored on a server by this app.";

interface Props {
  /** Whether the tab is showing. The database is not downloaded before it first is. */
  open: boolean;
  embed: (texts: string[]) => Promise<number[][]>;
}

export function LabPanel({ open, embed }: Props) {
  const library = useLibrary(open, embed);
  const { race, running, callsLeft, error, run, keep } = useRace(library, embed);
  const [question, setQuestion] = useState("");
  const [picked, setPicked] = useState(FIRST_PICK);
  const [useMemory, setUseMemory] = useState(true);

  /** A fourth pick takes the place of the oldest one. */
  const toggle = (id: string) =>
    setPicked((current) =>
      current.includes(id)
        ? current.filter((other) => other !== id)
        : [...current, id].slice(-MODELS_PER_RACE),
    );
  const empty = library.total === 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    run(question.trim(), picked, useMemory);
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <LibraryCard library={library} />

        <Card aria-label="Ask the models">
          <Section title="Ask up to three models at once" info={ASK_INFO}>
            <form onSubmit={submit} className="flex flex-col gap-4">
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder={
                  empty ? "Add some text first, then ask about it..." : "Ask about your text..."
                }
                rows={2}
                maxLength={MAX_QUESTION_LENGTH}
                aria-label="Question for the models"
                className="w-full resize-none bg-transparent text-lg leading-relaxed text-ink placeholder:text-muted focus:outline-none"
              />
              {!empty && !question && (
                <ul className="flex flex-wrap gap-2">
                  {EXAMPLE_QUESTIONS.map((example) => (
                    <li key={example}>
                      <button
                        type="button"
                        onClick={() => setQuestion(example)}
                        className={QUIET_BUTTON}
                      >
                        {example}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <fieldset className="border-t border-line pt-4">
                <legend className="float-left mb-3 text-sm font-medium text-ink">
                  Pick up to {MODELS_PER_RACE} models
                </legend>
                {MODEL_GROUPS.map(({ heading, models }) => (
                  <div key={heading} className="clear-both mb-3 last:mb-0">
                    <p className="mb-1.5 text-xs text-muted">{heading}</p>
                    <div className="flex flex-wrap gap-2">
                      {models.map(({ id, name, maker }) => {
                        const on = picked.includes(id);
                        return (
                          <label
                            key={id}
                            title={`${name} by ${maker}`}
                            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${
                              on
                                ? "border-accent bg-accent/10 text-ink"
                                : "border-line text-soft hover:border-muted"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={on}
                              onChange={() => toggle(id)}
                              className="sr-only"
                            />
                            {name} <span className="sr-only">{maker}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </fieldset>
              <label className="flex items-center gap-2 text-sm text-soft">
                <input
                  type="checkbox"
                  checked={useMemory}
                  onChange={(event) => setUseMemory(event.target.checked)}
                  className="h-4 w-4 accent-accent"
                />
                Use answers I kept before
              </label>
              <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
                <button
                  type="submit"
                  disabled={!question.trim() || picked.length === 0 || empty || running}
                  className={BUTTON}
                >
                  {running ? "Answering..." : picked.length > 1 ? "Race them" : "Ask"}
                </button>
                {callsLeft !== null && (
                  <span className="text-xs tabular-nums text-muted">
                    {callsLeft} of {VISITOR_DAILY_CALLS} AI calls left for you today
                  </span>
                )}
              </div>
              {error && (
                <p role="alert" className="text-sm text-red-700 dark:text-red-400">
                  {error}
                </p>
              )}
            </form>
          </Section>
        </Card>
      </div>

      {race && <RaceView race={race} onKeep={keep} />}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        {library.standings.length > 0 && <Standings standings={library.standings} />}
        {library.memories.length > 0 && (
          <MemoryList
            memories={library.memories}
            onForget={(id) => library.change((store) => store.forget(id))}
          />
        )}
      </div>
    </div>
  );
}
