import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { ScoreRing } from "./ScoreRing";

function arcs(container: HTMLElement) {
  return [...container.querySelectorAll("circle[stroke-dasharray]")].map((arc) => [
    arc.getAttribute("stroke-dasharray"),
    arc.getAttribute("stroke-dashoffset"),
  ]);
}

test("draws each share where the one before it ends", () => {
  const { container } = render(
    <ScoreRing scores={{ positive: 0.484, neutral: 0.363, negative: 0.153 }} />,
  );

  expect(arcs(container)).toEqual([
    ["484 1000", "0"],
    ["363 1000", "-484"],
    ["153 1000", "-847"],
  ]);
});

test("draws an empty ring while there is nothing to show", () => {
  const { container } = render(<ScoreRing scores={null} />);

  expect(arcs(container)).toEqual([]);
});
