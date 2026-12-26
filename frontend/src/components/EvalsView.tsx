"use client";

import { useId, useState } from "react";
import { EVAL_GROUPS } from "./evalList";

type EvalGroupData = (typeof EVAL_GROUPS)[number];

/** Every test as one figure, in groups. Picking a figure opens its detail under its own group. */
export function EvalsView() {
  return (
    <div className="space-y-7">
      {EVAL_GROUPS.map((group, index) => (
        <EvalGroup key={group.name} {...group} startsOpen={index === 0} />
      ))}
    </div>
  );
}

function EvalGroup({ name, tests, startsOpen }: EvalGroupData & { startsOpen: boolean }) {
  const [picked, setPicked] = useState(startsOpen ? tests[0] : null);
  const detailId = useId();

  return (
    <section aria-label={name}>
      <h2 className="mb-2 text-sm font-medium text-soft">{name}</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tests.map((test) => (
          <button
            key={test.name}
            type="button"
            aria-expanded={test === picked}
            aria-controls={detailId}
            onClick={() => setPicked(test === picked ? null : test)}
            className="rounded-xl border border-line px-3 py-3 text-left transition hover:border-muted aria-expanded:border-accent aria-expanded:bg-accent/10"
          >
            <span className="block text-xs text-soft">{test.name}</span>
            <span className="mt-1 block text-xl font-semibold tabular-nums text-ink">
              {test.figure}
            </span>
            <span className="block text-xs text-muted">{test.meaning}</span>
          </button>
        ))}
      </div>
      <div id={detailId}>
        {picked && (
          <div className="mt-6 border-b border-line pb-7 [section:last-child_&]:border-0 [section:last-child_&]:pb-0">
            <picked.Detail />
          </div>
        )}
      </div>
    </section>
  );
}
