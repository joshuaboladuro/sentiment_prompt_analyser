import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { AnswerText } from "./AnswerText";

test("shows the text as it was written until the formatting is ready", () => {
  render(<AnswerText text="**Late** again" />);

  expect(screen.getByText("**Late** again")).toBeTruthy();
});

test("turns bold text and lists into formatting", async () => {
  render(<AnswerText text={"**Original**\n\n- late\n- broken"} />);

  expect((await screen.findByText("Original")).tagName).toBe("STRONG");
  expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
    "late",
    "broken",
  ]);
});

test("keeps single line breaks", async () => {
  render(<AnswerText text={"**First**  \nSecond"} />);

  expect((await screen.findByText("First")).parentElement?.textContent).toBe("First\nSecond");
});

test("shows a table", async () => {
  render(<AnswerText text={"| Text | Negative |\n| --- | --- |\n| Late | 57.3% |"} />);

  expect((await screen.findByRole("cell", { name: "57.3%" })).tagName).toBe("TD");
});

test("never loads an image or offers a link from an answer", async () => {
  const { container } = render(
    <AnswerText text="**See** ![x](https://example.com/a.png) and [this](https://example.com)" />,
  );
  await screen.findByText("See");

  expect(container.querySelector("img, a")).toBeNull();
  expect(container.textContent).toContain("this");
});

test("reads a citation as plain text", async () => {
  render(<AnswerText text="**Parcels** are late [1, 2]." />);

  expect((await screen.findByText("Parcels")).parentElement?.textContent).toBe(
    "Parcels are late [1, 2].",
  );
});
