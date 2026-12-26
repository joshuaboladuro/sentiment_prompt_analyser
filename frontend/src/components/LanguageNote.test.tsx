import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { LanguageNote } from "./LanguageNote";

const FRENCH = "C'est vraiment nul, je ne reviendrai jamais.";
const ENGLISH = "The parcel came a week late.";

test("warns about one message in another language", async () => {
  render(<LanguageNote messages={[FRENCH]} />);

  expect(await screen.findByText("Probably not in English.")).toBeTruthy();
  expect(screen.queryByText(/of these/)).toBeNull();
});

test("counts them in a batch", async () => {
  render(<LanguageNote messages={[ENGLISH, FRENCH, ENGLISH]} />);

  expect(await screen.findByText(/1 of these 3 messages/)).toBeTruthy();
});

test("goes away when the text is changed to English", async () => {
  const { rerender, container } = render(<LanguageNote messages={[FRENCH]} />);
  await screen.findByText("Probably not in English.");

  rerender(<LanguageNote messages={[ENGLISH]} />);

  await expect.poll(() => container.textContent).toBe("");
});
