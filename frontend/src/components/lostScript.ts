export const STALLED_NOTICE_ID = "stalled-notice";
export const RELOADED_KEY = "reloaded-for-a-script";

/**
 * The page is drawn on the server, so when one of its script files fails to download it looks
 * finished but nothing responds. While the page is still loading this reloads it, once a visit,
 * because a second try nearly always works. After that, or if the first try was already used, it
 * shows a notice. Kept as a string because it has to run before, and without, the scripts it watches.
 */
export const RECOVER_FROM_LOST_SCRIPT = `
(function () {
  function show() {
    var notice = document.getElementById("${STALLED_NOTICE_ID}");
    if (notice) notice.hidden = false;
    else document.addEventListener("DOMContentLoaded", show, { once: true });
  }
  function claimReload() {
    try {
      if (document.readyState === "complete" || sessionStorage.getItem("${RELOADED_KEY}")) return false;
      sessionStorage.setItem("${RELOADED_KEY}", "yes");
      return true;
    } catch (error) {
      return false;
    }
  }
  addEventListener("error", function (event) {
    if (!event.target || event.target.tagName !== "SCRIPT") return;
    if (claimReload()) location.reload();
    else show();
  }, true);
})();
`;
