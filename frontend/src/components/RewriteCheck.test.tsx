import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import results from "@/evals/rewrites.json";
import { RewriteCheck } from "./RewriteCheck";

test("shows the kinder share and the kept point side by side", () => {
  render(<RewriteCheck />);

  for (const [name, share] of [
    ["Kinder", results.kinder],
    ["Same point", results.keptPoint],
  ] as const) {
    expect(screen.getByText(name).parentElement?.textContent).toContain(
      `${(share * 100).toFixed(1)}%`,
    );
  }
});
