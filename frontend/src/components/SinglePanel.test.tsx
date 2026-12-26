import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import type { ModelStatus } from "@/analysis/client";
import { MIXED_EXAMPLE } from "./examples";
import { SinglePanel } from "./SinglePanel";

const LOADING: ModelStatus = { phase: "loading", loadedBytes: 1, totalBytes: 2 };

const panel = (
  <SinglePanel
    status={LOADING}
    classify={async () => []}
    emotionStatus={LOADING}
    readEmotions={async () => []}
    labelStatus={LOADING}
    shareLabels={async () => []}
    onAskAi={() => {}}
  />
);

test("keeps what was typed before the scripts loaded", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(panel);
  container.querySelector("textarea")!.value = "Too slow";

  render(panel, { container, hydrate: true });

  expect(await screen.findByText("8/2000")).toBeTruthy();
  expect(screen.getByLabelText<HTMLTextAreaElement>("Text to analyse").value).toBe("Too slow");
});

function box() {
  return screen.getByLabelText<HTMLTextAreaElement>("Text to analyse");
}

test("opens on an example, all of it selected once the box is used", () => {
  render(panel);

  expect(box().value).toBe(MIXED_EXAMPLE);
  fireEvent.focus(box());
  expect(box().selectionEnd! - box().selectionStart!).toBe(MIXED_EXAMPLE.length);
});

test("brings an example back from the empty state", () => {
  render(panel);
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(box().value).toBe("");

  fireEvent.click(screen.getByRole("button", { name: "Try an example" }));

  expect(box().value).toBe(MIXED_EXAMPLE);
});
