import { expect, test } from "vitest";
import { comparisonToMake, givesText, losesPoint, swappedRewrite } from "./rewriteCheck";
import { LOST_POINT } from "./toolResults";

const PROMPT = 'Make this kinder: "You are late."';
const compare = (after: string) => ({ name: "compare", input: { before: "You are late.", after } });

test("finds a text in an answer whatever its quote marks and styling", () => {
  const rewrite = "It’s late. Could you hurry?";

  expect(givesText('Try this:\n\n**"It\'s late, could you hurry?"**', rewrite)).toBe(true);
  expect(givesText("Try this: It’s a bit late. Could you hurry?", rewrite)).toBe(false);
});

test("names the measured rewrite when the answer offers another wording", () => {
  const steps = [compare("Are you running late?"), compare("Is everything all right?")];

  const swapped = swappedRewrite(PROMPT, steps, 'Try "Did the bus let you down?"');

  expect(swapped?.after).toBe("Is everything all right?");
  expect(swappedRewrite(PROMPT, steps, 'Try "Are you running late?"')).toBeNull();
});

test("says nothing when both versions came from the visitor", () => {
  const prompt = 'Is "Are you running late?" better than "You are late."?';

  expect(swappedRewrite(prompt, [compare("Are you running late?")], "The first one.")).toBeNull();
});

test("says nothing when no rewrite was compared", () => {
  const steps = [{ name: "classify", input: { text: "You are late." } }];

  expect(swappedRewrite(PROMPT, steps, "It is negative.")).toBeNull();
});

test("measures the rewrite in the answer against the original", () => {
  const steps = [compare("Are you running late?")];
  const answer = 'A "kinder" version of "You are late." is **"Did the bus let you down?"**';

  expect(comparisonToMake(PROMPT, steps, answer)).toEqual({
    before: "You are late.",
    after: "Did the bus let you down?",
  });
  expect(comparisonToMake(PROMPT, steps, "Ask about the bus instead.")).toBeNull();
  expect(comparisonToMake(PROMPT, steps, 'Try "Are you running late?"')).toBeNull();
});

test("judges the point of the rewrite that the answer gives, not the last one tried", () => {
  const kept = { ...compare("Are you running late?"), output: "Same point: 92.0%." };
  const lost = { ...compare("You are early."), output: `Same point: 3.0%, so ${LOST_POINT}.` };

  expect(losesPoint(PROMPT, [kept, lost], 'Try "Are you running late?"')).toBe(false);
  expect(losesPoint(PROMPT, [kept, lost], 'Try "You are early."')).toBe(true);
  expect(losesPoint(PROMPT, [kept, lost], "Ask about the bus instead.")).toBe(true);
});

test("does not question the point of a version the visitor wrote", () => {
  const prompt = 'Is "You are early." kinder than "You are late."?';
  const step = { ...compare("You are early."), output: LOST_POINT };

  expect(losesPoint(prompt, [step], "Yes.")).toBe(false);
});
