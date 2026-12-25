import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { VersionDiff } from "./VersionDiff";

function marked(container: HTMLElement, tag: "del" | "ins"): string[] {
  return Array.from(container.querySelectorAll(tag), (element) => element.textContent ?? "");
}

test("strikes out what left the first version and marks what joined the second", () => {
  const { container } = render(
    <VersionDiff first="Fix this now." second="Could you fix this please?" />,
  );

  expect(marked(container, "del")).toEqual(["now"]);
  expect(marked(container, "ins")).toEqual(["Could", "you", "please"]);
  expect(container.textContent).toContain("Wording: 1 word taken out, 3 words put in");
});
