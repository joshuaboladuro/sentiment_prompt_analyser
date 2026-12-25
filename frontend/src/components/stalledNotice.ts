export const STALLED_NOTICE_ID = "stalled-notice";

/**
 * The page is drawn on the server, so when one of its script files fails to download it looks
 * finished but nothing responds. This shows the notice the moment a script file fails.
 * Kept as a string because it has to run before, and without, the scripts it watches.
 */
export const SHOW_STALLED_NOTICE_SCRIPT = `
(function () {
  function show() {
    var notice = document.getElementById("${STALLED_NOTICE_ID}");
    if (notice) notice.hidden = false;
    else document.addEventListener("DOMContentLoaded", show, { once: true });
  }
  addEventListener("error", function (event) {
    if (event.target && event.target.tagName === "SCRIPT") show();
  }, true);
})();
`;
