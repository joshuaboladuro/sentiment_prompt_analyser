import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { MixedNote } from "./MixedNote";

test("says how many sentences sit on each side", () => {
  render(<MixedNote mixed={{ positive: 1, negative: 2, total: 4 }} />);

  expect(screen.getByText(/1 of 4 sentences reads positive and 2 read negative/)).toBeTruthy();
});
