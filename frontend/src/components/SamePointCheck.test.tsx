import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import results from "@/evals/claim.json";
import { SamePointCheck } from "./SamePointCheck";

test("shows the saved figures for both measures, with the size of the test", () => {
  const { container } = render(<SamePointCheck />);

  const shares = [results.opposites, results.doubleNegatives].flatMap(({ claim, closeness }) =>
    [claim, closeness].map((figure) => (typeof figure === "number" ? figure : figure.toldApart)),
  );
  for (const share of shares) {
    expect(screen.getByText(`${(share * 100).toFixed(1)}%`)).toBeTruthy();
  }
  expect(container.textContent).toContain(
    `${results.opposites.pairs.toLocaleString("en-GB")} pairs from CANNOT`,
  );
});
