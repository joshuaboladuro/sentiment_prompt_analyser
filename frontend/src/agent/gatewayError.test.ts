import { expect, test } from "vitest";
import { GatewayError, refusalMessage } from "./gatewayError";
import { MODELS } from "./models";

const [MODEL] = MODELS;

test("asks for a pause when the model is over its rate limit", () => {
  const message = refusalMessage(new GatewayError("limit reached", 429), MODEL);

  expect(message).toContain(MODEL.name);
  expect(message).toContain("Try again in a minute");
});

test("suggests another model when this one is not on the plan", () => {
  const message = refusalMessage(new GatewayError("no access", 403), MODEL);

  expect(message).toBe(`${MODEL.name} is not available here at the moment. Pick another model.`);
});

test("leaves every other failure to the resting state", () => {
  expect(refusalMessage(new GatewayError("overloaded", 529), MODEL)).toBeNull();
  expect(refusalMessage(new Error("timed out"), MODEL)).toBeNull();
});
