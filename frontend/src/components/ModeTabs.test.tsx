import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, test } from "vitest";
import { ModePanel, ModeTabs, modeForKey, type Mode } from "./ModeTabs";

function Tabs() {
  const [mode, setMode] = useState<Mode>("single");
  return (
    <>
      <ModeTabs mode={mode} onChange={setMode} />
      <ModePanel mode="single" active={mode}>
        one message
      </ModePanel>
      <ModePanel mode="compare" active={mode}>
        compare
      </ModePanel>
    </>
  );
}

test("arrow keys wrap round at both ends", () => {
  expect(modeForKey("ArrowRight", "single")).toBe("compare");
  expect(modeForKey("ArrowRight", "study")).toBe("single");
  expect(modeForKey("ArrowLeft", "single")).toBe("study");
  expect(modeForKey("Home", "search")).toBe("single");
  expect(modeForKey("End", "search")).toBe("study");
});

test("other keys are left alone", () => {
  expect(modeForKey("a", "single")).toBeNull();
  expect(modeForKey("Enter", "single")).toBeNull();
});

test("the right arrow selects and focuses the next tab", () => {
  render(<Tabs />);

  fireEvent.keyDown(screen.getByRole("tab", { name: "One message" }), { key: "ArrowRight" });

  const compare = screen.getByRole("tab", { name: "Compare" });
  expect(compare.getAttribute("aria-selected")).toBe("true");
  expect(document.activeElement).toBe(compare);
});

test("only the selected tab is in the tab order", () => {
  render(<Tabs />);

  expect(screen.getByRole("tab", { name: "One message" }).tabIndex).toBe(0);
  expect(screen.getByRole("tab", { name: "Compare" }).tabIndex).toBe(-1);
});

test("each panel is named by its tab and only the selected one shows", () => {
  render(<Tabs />);

  expect(screen.getByRole("tabpanel", { name: "One message" })).toBeTruthy();
  expect(screen.queryByRole("tabpanel", { name: "Compare" })).toBeNull();
});
