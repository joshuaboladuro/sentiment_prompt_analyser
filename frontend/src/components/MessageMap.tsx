"use client";

import { useState, type PointerEvent } from "react";
import type { BatchResult } from "@/analysis/batch";
import { formatTenths, toTenths } from "@/analysis/percent";
import { fitToBox, nearestPoint, type Projection } from "@/analysis/projection";
import { LABELS, topLabel } from "@/analysis/types";
import { LABEL_STYLE } from "./labelStyle";

const WIDTH = 100;
const HEIGHT = 56;
const MARGIN = 4;
const CROWDED = 200;

interface Props {
  results: BatchResult[];
  projection: Projection;
  /** The name of the theme each message fell into, or null for a message outside every theme. */
  themeOf: (string | null)[];
}

/** A scatter of the batch with one dot per message, close together when they mean similar things. */
export function MessageMap({ results, projection, themeOf }: Props) {
  const [picked, setPicked] = useState<number | null>(null);

  const dots = fitToBox(projection.points, WIDTH, HEIGHT, MARGIN);
  /** Picks the dot nearest the pointer, since a single dot is too small a target for a finger. */
  const pickNearest = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * WIDTH;
    const y = ((event.clientY - box.top) / box.height) * HEIGHT;
    setPicked(nearestPoint(dots, x, y));
  };
  const radius = results.length > CROWDED ? 0.7 : 1.3;
  const pickedTheme = picked === null ? null : themeOf[picked];
  const standsOut = (position: number) =>
    picked === null ||
    position === picked ||
    (pickedTheme !== null && themeOf[position] === pickedTheme);

  return (
    <div className="mt-6">
      <h3 className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Map of the messages
      </h3>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Map of ${results.length} messages, placed by meaning and coloured by sentiment`}
        onPointerMove={pickNearest}
        onPointerDown={pickNearest}
        className="mt-3 w-full cursor-crosshair touch-pan-y rounded-xl border border-zinc-100 dark:border-zinc-800"
      >
        {dots.map(([x, y], position) => (
          <circle
            key={position}
            cx={x}
            cy={y}
            r={position === picked ? radius * 1.6 : radius}
            fill={LABEL_STYLE[topLabel(results[position].scores)].color}
            opacity={standsOut(position) ? 0.9 : 0.2}
          />
        ))}
      </svg>
      <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-zinc-600 dark:text-zinc-300">
        {LABELS.map((label) => (
          <span key={label} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="h-2 w-2 rounded-full"
              style={{ background: LABEL_STYLE[label].color }}
            />
            {LABEL_STYLE[label].name}
          </span>
        ))}
      </p>
      <PickedMessage result={picked === null ? null : results[picked]} theme={pickedTheme} />
      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
        Each message is 384 numbers. The map keeps the two directions they vary along most
        (principal component analysis), which hold {(projection.kept * 100).toFixed(1)}% of the
        spread between these messages. Dots that sit together usually mean similar things, but the
        rest of the spread is not shown, so read it as a sketch.
      </p>
    </div>
  );
}

function PickedMessage({ result, theme }: { result: BatchResult | null; theme: string | null }) {
  if (!result) {
    return (
      <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
        Point at the map, or tap it, to read the nearest message.
      </p>
    );
  }

  const label = topLabel(result.scores);
  return (
    <p className="mt-3 text-sm text-zinc-800 dark:text-zinc-200">
      &ldquo;{result.text}&rdquo;{" "}
      <span className={`whitespace-nowrap font-medium tabular-nums ${LABEL_STYLE[label].text}`}>
        {LABEL_STYLE[label].name} {formatTenths(toTenths(result.scores)[label])}
      </span>{" "}
      <span className="text-zinc-500 dark:text-zinc-400">
        {theme ? (
          <>
            Theme: <span className="capitalize">{theme}</span>
          </>
        ) : (
          "Not in a theme"
        )}
      </span>
    </p>
  );
}
