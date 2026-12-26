import { expect, test } from "vitest";
import { measureSupport } from "./support";

const embed = async (texts: string[]) =>
  texts.map((text) => (text.includes("late") ? [1, 0] : [0, 1]));

test("counts the sentences close to a passage and names the rest", async () => {
  const support = await measureSupport("Parcels are late [1]. Buy a boat.", [[1, 0]], embed);

  expect(support).toEqual({ sentences: 2, backed: 1, unbacked: ["Buy a boat."] });
});

test("does not count a trailing citation as a sentence", async () => {
  expect(await measureSupport("Parcels are late. [1, 2]", [[1, 0]], embed)).toEqual({
    sentences: 1,
    backed: 1,
    unbacked: [],
  });
});

test("has nothing to count in an empty answer", async () => {
  expect(await measureSupport("", [[1, 0]], embed)).toEqual({
    sentences: 0,
    backed: 0,
    unbacked: [],
  });
});
