import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { ClaimCheck } from "./ClaimCheck";

const READY = { phase: "ready" } as const;

test("loads nothing until it is pressed", () => {
  const onRequest = vi.fn();
  render(
    <ClaimCheck
      requested={false}
      onRequest={onRequest}
      likelihood={null}
      hint={null}
      status={READY}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Check they make the same point" }));

  expect(onRequest).toHaveBeenCalledOnce();
});

test("shows how the download is going, then that it is checking", () => {
  const loading = { phase: "loading", loadedBytes: 5_000_000, totalBytes: 26_000_000 } as const;
  const { rerender } = render(
    <ClaimCheck requested onRequest={vi.fn()} likelihood={null} hint={null} status={loading} />,
  );
  expect(screen.getByText(/^Downloading the label model/)).toBeTruthy();

  rerender(
    <ClaimCheck requested onRequest={vi.fn()} likelihood={null} hint={null} status={READY} />,
  );
  expect(screen.getByText("Checking both versions...")).toBeTruthy();
});

test("warns only when neither version follows from the other", () => {
  const { rerender } = render(
    <ClaimCheck requested onRequest={vi.fn()} likelihood={0.5} hint={null} status={READY} />,
  );
  expect(screen.getByRole("heading").textContent).toBe("Same point: 50.0%");
  expect(screen.queryByText("Read both again.")).toBeNull();

  rerender(
    <ClaimCheck requested onRequest={vi.fn()} likelihood={0.012} hint={null} status={READY} />,
  );
  expect(screen.getByRole("heading").textContent).toBe("Same point: 1.2%");
  expect(screen.getByText("Read both again.")).toBeTruthy();
});
