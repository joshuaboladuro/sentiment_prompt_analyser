import { expect, test } from "vitest";
import { looksForeign } from "./english";
import model from "./english.json";
import { EXAMPLE_MESSAGES, EXAMPLE_REVIEWS } from "@/components/examples";

test.each([
  "C'est vraiment nul, je ne reviendrai jamais.",
  "Das Essen war leider schon kalt.",
  "El servicio fue muy malo, no vuelvo.",
  "Zamówienie przyszło tydzień za późno.",
  "商品が壊れていました。",
  "Заказ так и не приехал.",
])("notices %s", (text) => {
  expect(looksForeign(text, model)).toBe(true);
});

test.each([
  "ngl this update slaps fr fr",
  "omg ur so funny lol cant stop",
  "wagwan bruv, dis ting is peng",
  "Bonjour, my parcel is still late",
  "The café in Kraków was lovely, José was a star.",
  "Loving it 😍😍😍 #MerciBeaucoup @jeanpierre https://example.fr/bonjour",
])("lets %s pass", (text) => {
  expect(looksForeign(text, model)).toBe(false);
});

test("says nothing about a word or two, or about no words at all", () => {
  expect(looksForeign("Pizza margherita", model)).toBe(false);
  expect(looksForeign("👍👍 10/10", model)).toBe(false);
});

test("never questions the example messages", () => {
  const questioned = [...EXAMPLE_MESSAGES, ...EXAMPLE_REVIEWS].filter((text) =>
    looksForeign(text, model),
  );

  expect(questioned).toEqual([]);
});
