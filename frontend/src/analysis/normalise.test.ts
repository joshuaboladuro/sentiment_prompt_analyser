import { expect, test } from "vitest";
import { normalise } from "./normalise";

test("masks user names and links", () => {
  expect(normalise("@joshua look at https://example.com/a?b=1 now")).toBe("@user look at http now");
});

test("leaves ordinary text alone", () => {
  expect(normalise("Email me at 5pm, thanks!")).toBe("Email me at 5pm, thanks!");
});
