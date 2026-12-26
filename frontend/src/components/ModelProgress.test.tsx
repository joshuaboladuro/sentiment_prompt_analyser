import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { ModelProgress } from "./ModelProgress";

test("shows download progress in megabytes", () => {
  render(
    <ModelProgress
      status={{ phase: "loading", loadedBytes: 11_550_000, totalBytes: 23_100_000 }}
      onRetry={() => {}}
    />,
  );

  expect(screen.getByText("11.6 of 23.1 MB")).toBeTruthy();
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("50");
});

test("says the model is starting once every byte has arrived", () => {
  render(
    <ModelProgress
      status={{ phase: "loading", loadedBytes: 23_100_000, totalBytes: 23_100_000 }}
      onRetry={() => {}}
    />,
  );

  expect(screen.getByText("Starting the model")).toBeTruthy();
  expect(screen.queryByText(/Downloading/)).toBeNull();
});

test("says the text stays on the device once the model is ready", () => {
  render(<ModelProgress status={{ phase: "ready" }} onRetry={() => {}} />);

  expect(screen.getByText(/scoring never sends your text anywhere/)).toBeTruthy();
});

test("offers another try when the model fails to load", () => {
  const onRetry = vi.fn();
  render(<ModelProgress status={{ phase: "error", message: "network" }} onRetry={onRetry} />);

  expect(screen.getByRole("alert").textContent).toMatch(/could not load/);
  fireEvent.click(screen.getByRole("button", { name: "try again" }));
  expect(onRetry).toHaveBeenCalledOnce();
});
