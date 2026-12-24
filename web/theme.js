// The choice made on the site and the one made here are the same choice.
const storageKey = "regex-for-humans-theme";
const picker = /** @type {HTMLSelectElement|null} */ (document.getElementById("interface-theme"));
const system = window.matchMedia("(prefers-color-scheme: dark)");
let theme = "system";
try {
  // Before December 2026 the workshop had its own key.
  const saved =
    localStorage.getItem(storageKey) ?? localStorage.getItem("regex-for-humans:workshop-theme");
  if (saved === "light" || saved === "dark") theme = saved;
} catch {
  /* Storage is optional. */
}

function apply() {
  document.documentElement.dataset.theme =
    theme === "system" ? (system.matches ? "dark" : "light") : theme;
}

system.addEventListener("change", apply);
apply();
if (picker) {
  picker.value = theme;
  picker.addEventListener("change", () => {
    theme = picker.value;
    apply();
    try {
      localStorage.setItem(storageKey, theme);
    } catch {
      /* Storage is optional. */
    }
  });
  picker.disabled = false;
}
