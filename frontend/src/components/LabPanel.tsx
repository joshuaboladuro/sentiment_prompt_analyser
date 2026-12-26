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

  const toggle = (id: string) =>
    setPicked((current) =>
      current.includes(id) ? current.filter((other) => other !== id) : [...current, id],
    );
  const empty = library.total === 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    run(question.trim(), picked, useMemory);
  }

  return (
    <div className="space-y-6">
      <p className="max-w-3xl text-zinc-600 dark:text-zinc-300">
        Find out which language model works best on your own text, open or closed. Add some reviews,
        notes or documents, ask a question, and up to three models answer it side by side from the
        same passages.
      </p>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <LibraryCard library={library} />

        <Card aria-label="Ask the models">
          <form onSubmit={submit} className="flex flex-col gap-5">
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={
                empty ? "Add some text first, then ask about it..." : "Ask about your text..."
              }
              rows={3}
              maxLength={MAX_QUESTION_LENGTH}
              aria-label="Question for the models"
              className="w-full resize-none bg-transparent text-lg leading-relaxed text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:placeholder:text-zinc-400 dark:text-zinc-100"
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
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-200">
                Pick up to {MODELS_PER_RACE} models
              </legend>
              {MODEL_GROUPS.map(({ heading, models }) => (
                <div key={heading} className="mt-3 first-of-type:mt-0">
                  <p className="mb-1.5 text-xs text-zinc-500 dark:text-zinc-400">{heading}</p>
                  <div className="flex flex-wrap gap-2">
                    {models.map(({ id, name, maker }) => {
                      const on = picked.includes(id);
                      return (
                        <label
                          key={id}
                          className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-500 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40 ${
                            on
                              ? "border-indigo-600 bg-indigo-50 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-950 dark:text-indigo-100"
                              : "border-zinc-200 text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            disabled={!on && picked.length >= MODELS_PER_RACE}
                            onChange={() => toggle(id)}
                            className="sr-only"
                          />
                          {name} <span className="text-xs opacity-75">{maker}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </fieldset>
            <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-200">
              <input
                type="checkbox"
                checked={useMemory}
                onChange={(event) => setUseMemory(event.target.checked)}
                className="h-4 w-4 accent-indigo-600"
              />
              Use answers I kept before
            </label>
            <div className="flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
              <button
                type="submit"
                disabled={!question.trim() || picked.length === 0 || empty || running}
                className={BUTTON}
              >
                {running ? "Answering..." : picked.length > 1 ? "Race them" : "Ask"}
              </button>
              {callsLeft !== null && (
                <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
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
          <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
            Your library stays in this browser. When you ask, the question, the passages found and
            any kept answers used are sent to the models. Nothing is stored on a server by this app.
          </p>
        </Card>
      </div>

      {race && <RaceView race={race} onKeep={keep} />}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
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
