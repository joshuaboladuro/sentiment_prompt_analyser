export const THEME_STORAGE_KEY = "theme";

/**
 * Runs before the page paints so a saved or system dark preference never flashes light first.
 * Kept as a string because it has to be inlined into the document head.
 */
export const APPLY_THEME_SCRIPT = `
(function () {
  try {
    var saved = localStorage.getItem("${THEME_STORAGE_KEY}");
    var dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", dark);
  } catch (error) {}
})();
`;
