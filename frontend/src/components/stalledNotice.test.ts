import { beforeAll, beforeEach, expect, test } from "vitest";
import { SHOW_STALLED_NOTICE_SCRIPT, STALLED_NOTICE_ID } from "./stalledNotice";

beforeAll(() => {
  new Function(SHOW_STALLED_NOTICE_SCRIPT)();
});

beforeEach(() => {
  document.body.innerHTML = `<p id="${STALLED_NOTICE_ID}" hidden></p>`;
});

function failToLoad(tag: string) {
  const element = document.body.appendChild(document.createElement(tag));
  element.dispatchEvent(new Event("error"));
}

test("shows the notice when a script file fails to download", () => {
  failToLoad("script");

  expect(document.getElementById(STALLED_NOTICE_ID)!.hidden).toBe(false);
});

test("stays hidden when something other than a script fails, such as a picture", () => {
  failToLoad("img");

  expect(document.getElementById(STALLED_NOTICE_ID)!.hidden).toBe(true);
});
