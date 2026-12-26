import { describe, expect, it } from "vitest";
import { looksForeign } from "./language";

describe("looksForeign", () => {
  it.each([
    "C'est vraiment nul, je ne reviendrai jamais.",
    "Das Essen war super lecker",
    "El pedido llegó tarde y nadie contestó mis correos",
    "Paketim hala gelmedi, çok kötü bir hizmet",
  ])("notices %s", (text) => {
    expect(looksForeign(text)).toBe(true);
  });

  it("notices another alphabet, however short the message", () => {
    expect(looksForeign("Спасибо")).toBe(true);
    expect(looksForeign("とても良かった")).toBe(true);
  });

  it.each([
    "The delivery was late but the support team sorted it out quickly.",
    "nah fam dat ting is peng innit",
    "omg this is sooo good i cant even",
    "We had crème brûlée at a little café in Montréal and loved it",
    "This cannot wait until tomorrow",
    "𝗦𝗼 𝗽𝗿𝗼𝘂𝗱 𝗼𝗳 𝘁𝗵𝗶𝘀 𝘁𝗲𝗮𝗺",
  ])("leaves English alone: %s", (text) => {
    expect(looksForeign(text)).toBe(false);
  });

  it("stays quiet when there is too little to go on", () => {
    expect(looksForeign("")).toBe(false);
    expect(looksForeign("👍👍👍 10/10")).toBe(false);
    expect(looksForeign("Schadenfreude!")).toBe(false);
    expect(looksForeign("Merci beaucoup")).toBe(false);
  });

  it("does not count names, links and hashtags", () => {
    expect(looksForeign("@jean_dupont love it https://exemple.fr/merci #trèsbien")).toBe(false);
  });
});
