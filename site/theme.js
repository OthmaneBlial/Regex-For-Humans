// Runs before first paint (classic script in <head>) so a saved theme never flashes.
(() => {
  let saved = null;
  try {
    saved = localStorage.getItem("regex-for-humans-theme");
  } catch {
    // Storage can be unavailable (privacy mode); fall back to the system theme.
  }
  const system = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  document.documentElement.dataset.theme = saved === "light" || saved === "dark" ? saved : system;
})();
