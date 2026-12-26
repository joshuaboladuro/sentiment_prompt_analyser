import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { RECOVER_FROM_LOST_SCRIPT, STALLED_NOTICE_ID } from "./stalledNotice";

const reload = vi.fn();
const notice = () => document.getElementById(STALLED_NOTICE_ID)!;

beforeAll(() => {
  new Function("location", RECOVER_FROM_LOST_SCRIPT)({ reload });
});

beforeEach(() => {
  sessionStorage.clear();
  reload.mockClear();
  document.body.innerHTML = `<p id="${STALLED_NOTICE_ID}" hidden></p>`;
  vi.spyOn(document, "readyState", "get").mockReturnValue("interactive");
});

afterEach(() => vi.restoreAllMocks());

function failToLoad(tag: string) {
  const element = document.body.appendChild(document.createElement(tag));
  element.dispatchEvent(new Event("error"));
}

test("reloads the page the first time a script file fails to download", () => {
  failToLoad("script");

  expect(reload).toHaveBeenCalledOnce();
  expect(notice().hidden).toBe(true);
});

test("shows the notice instead of reloading a second time", () => {
  failToLoad("script");
  failToLoad("script");

  expect(reload).toHaveBeenCalledOnce();
  expect(notice().hidden).toBe(false);
});

test("never reloads a page that has finished loading and may hold someone's work", () => {
  vi.spyOn(document, "readyState", "get").mockReturnValue("complete");

  failToLoad("script");

  expect(reload).not.toHaveBeenCalled();
  expect(notice().hidden).toBe(false);
});

test("does nothing when something other than a script fails, such as a picture", () => {
  failToLoad("img");

  expect(reload).not.toHaveBeenCalled();
  expect(notice().hidden).toBe(true);
});
