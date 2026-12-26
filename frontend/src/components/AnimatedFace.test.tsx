import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { AnimatedFace } from "./AnimatedFace";

test("is hidden from screen readers and is not a tab stop", () => {
  const { container } = render(<AnimatedFace label="positive" color="#1fa971" />);
  const face = container.firstElementChild as HTMLElement;

  expect(face.getAttribute("aria-hidden")).toBe("true");
  expect(face.tabIndex).toBe(-1);
});
