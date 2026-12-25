import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ModelProgress } from "./ModelProgress";

test("shows download progress in megabytes", () => {
  render(
    <ModelProgress
      status={{ phase: "loading", loadedBytes: 11_550_000, totalBytes: 23_100_000 }}
    />,
  );

  expect(screen.getByText("11.6 of 23.1 MB")).toBeTruthy();
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("50");
});

test("says the text stays on the device once the model is ready", () => {
  render(<ModelProgress status={{ phase: "ready" }} />);

  expect(screen.getByText(/scoring never sends your text anywhere/)).toBeTruthy();
});

test("tells the visitor what to do when the model fails to load", () => {
  render(<ModelProgress status={{ phase: "error", message: "network" }} />);

  expect(screen.getByRole("alert").textContent).toMatch(/Refresh the page/);
});
