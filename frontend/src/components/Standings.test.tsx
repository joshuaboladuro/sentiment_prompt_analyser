import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Standings } from "./Standings";

const STANDING = {
  model: "openai/gpt-oss-20b",
  races: 4,
  wins: 3,
  milliseconds: 1500,
  dollars: 0.00003,
  backedShare: 0.75,
};

function cells() {
  const [, row] = screen.getAllByRole("row");
  return [...row.children].map((cell) => cell.textContent);
}

test("shows how a model has done over its races", () => {
  render(<Standings standings={[STANDING]} />);

  expect(cells()).toEqual(["gpt-oss 20B", "3 of 4", "75%", "1.5s", "$0.03"]);
});

test("says none when a model never wrote a sentence to check", () => {
  render(<Standings standings={[{ ...STANDING, backedShare: null }]} />);

  expect(cells()[2]).toBe("none");
});

test("can be scrolled from the keyboard on a narrow screen", () => {
  render(<Standings standings={[STANDING]} />);

  expect(screen.getByRole("group", { name: "Table of results" }).tabIndex).toBe(0);
});
