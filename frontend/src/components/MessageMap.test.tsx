import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import type { BatchResult } from "@/analysis/batch";
import type { Projection } from "@/analysis/projection";
import { MessageMap } from "./MessageMap";

const RESULTS: BatchResult[] = [
  { text: "Late parcel", scores: { positive: 0.05, neutral: 0.15, negative: 0.8 }, emotion: null },
  {
    text: "Parcel never came",
    scores: { positive: 0.1, neutral: 0.2, negative: 0.7 },
    emotion: null,
  },
  {
    text: "Lovely colour",
    scores: { positive: 0.9, neutral: 0.07, negative: 0.03 },
    emotion: null,
  },
];
const PROJECTION: Projection = {
  points: [
    [-1, 0],
    [-0.8, 0.1],
    [1, 0],
  ],
  kept: 0.4321,
};
const THEME_OF = ["parcel", "parcel", null];

/** Presses the map at a spot given in the units of its own 100 by 56 drawing area. */
function press(x: number, y: number) {
  const map = screen.getByRole("img");
  map.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 56 }) as DOMRect;
  fireEvent.pointerDown(map, { clientX: x, clientY: y });
}

function dots(): SVGCircleElement[] {
  return Array.from(screen.getByRole("img").querySelectorAll("circle"));
}

test("draws one dot per message in the colour of its top label", () => {
  render(<MessageMap results={RESULTS} projection={PROJECTION} themeOf={THEME_OF} />);

  expect(screen.getByRole("img").getAttribute("aria-label")).toContain("3 messages");
  expect(dots().map((dot) => dot.getAttribute("fill"))).toEqual(["#ef4444", "#ef4444", "#10b981"]);
});

test("states how much of the spread the map keeps", () => {
  render(<MessageMap results={RESULTS} projection={PROJECTION} themeOf={THEME_OF} />);

  expect(screen.getByText(/43\.2% of the\s+spread/)).toBeTruthy();
});

test("shows the message, score and theme of the nearest dot and fades the other themes", () => {
  render(<MessageMap results={RESULTS} projection={PROJECTION} themeOf={THEME_OF} />);

  press(5, 30);

  expect(screen.getByText(/Late parcel/)).toBeTruthy();
  expect(screen.getByText("Negative 80.0%")).toBeTruthy();
  expect(screen.getByText("parcel")).toBeTruthy();
  expect(dots().map((dot) => dot.getAttribute("opacity"))).toEqual(["0.9", "0.9", "0.2"]);
});

test("says when a picked message is in no theme", () => {
  render(<MessageMap results={RESULTS} projection={PROJECTION} themeOf={THEME_OF} />);

  press(95, 30);

  expect(screen.getByText("Not in a theme")).toBeTruthy();
});
