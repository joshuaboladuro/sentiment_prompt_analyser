import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { EmojiNote } from "./EmojiNote";

test("says that emoji are not read", () => {
  render(<EmojiNote texts={["Got your email 😡"]} />);

  expect(screen.getByText("The model cannot read emoji.")).toBeTruthy();
});

test("says when a message has nothing the model can read", () => {
  render(<EmojiNote texts={["😡😡"]} />);

  expect(screen.getByText("There are no words here.")).toBeTruthy();
});

test("counts them in a batch", () => {
  render(<EmojiNote texts={["Great 👍", "Fine.", "😡"]} />);

  expect(screen.getByText("2 of 3 messages use emoji the model cannot read.")).toBeTruthy();
});

test("stays out of the way of plain words", () => {
  const { container } = render(<EmojiNote texts={["Great, thanks."]} />);

  expect(container.innerHTML).toBe("");
});
