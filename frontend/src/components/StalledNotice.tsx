import { STALLED_NOTICE_ID } from "./stalledNotice";

const BOX =
  "mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100";

/** Says so when the scoring cannot start, instead of leaving a page that looks ready and is not. */
export function StalledNotice() {
  return (
    <>
      <p id={STALLED_NOTICE_ID} role="alert" hidden className={BOX}>
        Part of this page did not download, so it will not respond yet.{" "}
        <a href="" className="font-medium underline">
          Reload the page
        </a>{" "}
        to try again.
      </p>
      <noscript>
        <p className={BOX}>
          The scoring runs as JavaScript in your browser, so this page needs JavaScript turned on.
        </p>
      </noscript>
    </>
  );
}
