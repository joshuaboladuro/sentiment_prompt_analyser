import { expect, test } from "vitest";
import { describeNegation } from "./negation";

test("names the version that has a negative word when the other has none", () => {
  expect(describeNegation("It does not work.", "It works.")).toContain("Only the first version");
  expect(describeNegation("I like it.", "I don’t like it.")).toContain("Only the second version");
  expect(describeNegation("Nobody answered.", "They answered.")).toContain("first");
});

test("stays quiet when both versions or neither have one", () => {
  expect(describeNegation("It isn't ready.", "It is not ready yet.")).toBeNull();
  expect(describeNegation("It is late.", "It arrived late.")).toBeNull();
});

test("does not mistake a longer word for a negative one", () => {
  expect(describeNegation("I noticed another note.", "I saw a letter.")).toBeNull();
});
