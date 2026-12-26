import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { Lane } from "@/library/race";
import type { Race } from "@/library/useRace";
import { RaceView } from "./RaceView";

const SMALL = "mistral/ministral-3b";
const LARGE = "openai/gpt-oss-20b";

const PASSAGES = ["Three weeks and no word.", "It came a day early."].map((text) => ({
  text,
  source: "Reviews",
  similarity: 0.5,
}));

function answered(answer: string, unbacked: string[] = []): Lane {
  return {
    state: "answered",
    answer,
    milliseconds: 1234,
    dollars: 0.00005,
    tokens: 300,
    support: { sentences: 2, backed: 2 - unbacked.length, unbacked },
    entryId: 1,
  };
}

function raceOf(small: Lane, large: Lane, winner: string | null = null): Race {
  return {
    question: "What goes wrong?",
    evidence: { passages: PASSAGES, memories: [] },
    lanes: [
      { model: SMALL, lane: small },
      { model: LARGE, lane: large },
    ],
    winner,
  };
}

test("shows the time, the cost and how much of each answer is backed", () => {
  render(<RaceView race={raceOf(answered("Late [1]."), { state: "running" })} onKeep={vi.fn()} />);

  const lane = screen.getByRole("region", { name: "Ministral 3B" });
  expect(lane.textContent).toContain("1.2s");
  expect(lane.textContent).toContain("$0.05");
  expect(lane.textContent).toContain("2 of 2");
  expect(within(lane).queryByText("Few words in common with the passages")).toBeNull();
  expect(screen.getByRole("region", { name: "gpt-oss 20B" }).textContent).toContain(
    "Reading and writing...",
  );
});

test("shows no count for an answer that makes no claims", () => {
  const lane = {
    ...answered("The passages do not say."),
    support: { sentences: 0, backed: 0, unbacked: [] },
  };
  render(<RaceView race={raceOf(lane, { state: "running" })} onKeep={vi.fn()} />);

  expect(screen.getByRole("region", { name: "Ministral 3B" }).textContent).toContain("No claims");
});

test("names the sentences that no passage backs", () => {
  const lane = answered("Late [1]. Buy a boat.", ["Buy a boat."]);
  render(<RaceView race={raceOf(lane, { state: "running" })} onKeep={vi.fn()} />);

  const details = screen.getByText("Few words in common with the passages").parentElement!;
  expect(within(details).getByText("Buy a boat.")).toBeTruthy();
});

test("lists which models cited each passage", () => {
  const race = raceOf(answered("Late [1]."), answered("Late [1], or early [2]."));
  render(<RaceView race={race} onKeep={vi.fn()} />);

  const evidence = screen.getByRole("region", { name: "What the models were given" });
  const [first, second] = within(evidence).getAllByRole("listitem");
  expect(first.textContent).toContain("cited by Ministral 3B, gpt-oss 20B");
  expect(second.textContent).toContain("cited by gpt-oss 20B");
});

test("points out a citation to a passage that does not exist", () => {
  render(<RaceView race={raceOf(answered("Late [7]."), { state: "running" })} onKeep={vi.fn()} />);

  expect(screen.getByText("Points to [7], which it was never given.")).toBeTruthy();
});

test("keeps one answer and then stops offering", () => {
  const onKeep = vi.fn();
  const lanes: [Lane, Lane] = [answered("Late."), answered("Early.")];
  const { rerender } = render(<RaceView race={raceOf(...lanes)} onKeep={onKeep} />);

  fireEvent.click(screen.getAllByRole("button", { name: "Best answer, keep it" })[1]);
  expect(onKeep).toHaveBeenCalledWith(LARGE);

  rerender(<RaceView race={raceOf(...lanes, LARGE)} onKeep={onKeep} />);
  expect(screen.getByText("Kept as the best answer")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Best answer, keep it" })).toBeNull();
});

test("says why a model did not answer", () => {
  const stopped: Lane = {
    state: "stopped",
    reason: { status: "invalid", message: "Pick another model." },
  };
  render(<RaceView race={raceOf(stopped, { state: "running" })} onKeep={vi.fn()} />);

  expect(screen.getByText("Pick another model.")).toBeTruthy();
});
